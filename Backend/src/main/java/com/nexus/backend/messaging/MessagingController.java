package com.nexus.backend.messaging;

import com.nexus.backend.academic.*;
import com.nexus.backend.model.Role;
import com.nexus.backend.model.User;
import com.nexus.backend.repository.UserRepository;
import jakarta.persistence.EntityManager;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Semaphore;

@RestController
@RequestMapping("/api/messages")
@PreAuthorize("hasAnyRole('STUDENT','FACULTY')")
public class MessagingController {
    private static final int MAX_FILE=3_500_000, PAGE_SIZE=50;
    private final EntityManager em;
    private final UserRepository users;
    private final CourseRegistrationRepository registrations;
    private final CourseSectionRepository sections;
    private final Map<Long,SearchWindow> searches=new ConcurrentHashMap<>();
    private final TransactionTemplate reads;
    // Wake only recipients of a committed message. Database rows remain authoritative
    // across restarts; a bounded timed wait also handles multi-instance/fallback delivery.
    private final Map<Long,NoticeSignal> noticeSignals=new ConcurrentHashMap<>();
    private final Semaphore waitSlots=new Semaphore(24);
    private static final int NOTICE_LIMIT=50;
    private static final class NoticeSignal {
        private long generation;
        synchronized long generation(){return generation;}
        synchronized void wake(){generation++;notifyAll();}
        synchronized void awaitChange(long before,long millis){
            long until=System.nanoTime()+millis*1_000_000L;
            while(generation==before){
                long left=until-System.nanoTime();if(left<=0)return;
                try{wait(Math.max(1,left/1_000_000L));}catch(InterruptedException ex){Thread.currentThread().interrupt();return;}
            }
        }
    }
    private record SearchWindow(long minute,int count) {}
    private record Group(String semester,String code,String name) {}
    private record Access(String key,Group group,User peer) {}
    public record Person(Long id,String username,String name,String role) {}
    public record ThreadView(String id,String kind,String title,String subtitle,String courseCode,String semester,
                             Person peer,int memberCount,String lastMessage,Instant lastAt,boolean writable,long unreadCount) {}
    public record AttachmentView(Long id,String name,String contentType,Long size) {}
    public record MessageView(Long id,Person sender,String text,Instant createdAt,boolean mine,AttachmentView attachment) {}
    public record History(List<MessageView> messages,boolean hasMore) {}
    public record NoticeView(Long id,Long messageId,String conversationKey,String kind,String title,
                             String senderName,String preview,Instant createdAt) {}
    public record NoticeInbox(long unreadCount,Map<String,Long> unreadByConversation,List<NoticeView> notifications,
                              String revision,boolean hasMore) {}
    public record ReadRequest(Long throughMessageId) {}
    private record FileData(String name,String type,byte[] bytes) {}

    public MessagingController(EntityManager em,UserRepository users,CourseRegistrationRepository registrations,CourseSectionRepository sections,PlatformTransactionManager transactions){
        this.em=em;this.users=users;this.registrations=registrations;this.sections=sections;
        this.reads=new TransactionTemplate(transactions);this.reads.setReadOnly(true);
    }
    private static ResponseStatusException denied(){return new ResponseStatusException(HttpStatus.FORBIDDEN,"This conversation is not available to you.");}
    private static boolean messagingRole(User u){return u.getRole()==Role.STUDENT||u.getRole()==Role.FACULTY;}
    private User actor(UserDetails details){
        if(details==null)throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        User u=users.findByUsername(details.getUsername()).orElseThrow(()->new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        if(!u.isActive()||!messagingRole(u))throw denied();
        return u;
    }
    private static String label(User u){return u.getName()==null||u.getName().isBlank()?u.getUsername():u.getName();}
    private static Person person(User u){return new Person(u.getId(),u.getUsername(),label(u),u.getRole().name());}
    private static String groupKey(String semester,String code){
        String key=semester.trim().toUpperCase(Locale.ROOT)+"\u0000"+code.trim().toUpperCase(Locale.ROOT);
        return "course-"+Base64.getUrlEncoder().withoutPadding().encodeToString(key.getBytes(StandardCharsets.UTF_8));
    }
    private static String dmKey(long a,long b){return "direct-"+Math.min(a,b)+"-"+Math.max(a,b);}
    private static boolean validGroup(String semester,String code){return semester!=null&&!semester.isBlank()&&code!=null&&!code.isBlank();}
    private Map<String,Group> groups(User u){
        Map<String,Group> result=new LinkedHashMap<>();
        if(u.getRole()==Role.STUDENT){
            for(var r:registrations.findByStudentUsernameOrderByCreatedAtDesc(u.getUsername()))
                if(SemesterCourseRegistrationService.isSavedStatus(r.getStatus())&&validGroup(r.getSemester(),r.getCourseCode()))
                    result.putIfAbsent(groupKey(r.getSemester(),r.getCourseCode()),new Group(r.getSemester(),r.getCourseCode(),r.getCourseName()));
        }else{
            for(var s:sections.findByFacultyUsernameIgnoreCaseAndActiveTrueOrderBySemesterAscCourseCodeAscSectionCodeAsc(u.getUsername()))
                if(validGroup(s.getSemester(),s.getCourseCode()))
                    result.putIfAbsent(groupKey(s.getSemester(),s.getCourseCode()),new Group(s.getSemester(),s.getCourseCode(),s.getCourseName()));
        }
        return result;
    }
    private Access access(User u,String key){
        if(key==null||key.length()>192)throw denied();
        if(key.startsWith("course-")){
            Group g=groups(u).get(key);
            if(g==null)throw denied();
            return new Access(key,g,null);
        }
        if(key.matches("direct-[0-9]+-[0-9]+")){
            try{
                String[] p=key.split("-");
                long low=Long.parseLong(p[1]),high=Long.parseLong(p[2]);
                if(low>=high||!key.equals(dmKey(low,high))||u.getId()!=low&&u.getId()!=high)throw denied();
                long peerId=u.getId()==low?high:low;
                User peer=users.findById(peerId).filter(MessagingController::messagingRole).orElseThrow(MessagingController::denied);
                return new Access(key,null,peer);
            }catch(NumberFormatException ex){throw denied();}
        }
        throw denied();
    }
    private List<Person> groupMembers(Group g){
        List<User> enrolled=em.createQuery("select distinct u from User u, CourseRegistration r where lower(u.username)=lower(r.studentUsername) and u.active=true and u.role=:role and upper(r.semester)=upper(:sem) and upper(r.courseCode)=upper(:code) and upper(r.status) in ('SAVED','CONFIRMED')",User.class)
            .setParameter("role",Role.STUDENT).setParameter("sem",g.semester()).setParameter("code",g.code()).getResultList();
        List<User> assigned=em.createQuery("select distinct u from User u, CourseSection s where lower(u.username)=lower(s.facultyUsername) and u.active=true and u.role=:role and s.active=true and upper(s.semester)=upper(:sem) and upper(s.courseCode)=upper(:code)",User.class)
            .setParameter("role",Role.FACULTY).setParameter("sem",g.semester()).setParameter("code",g.code()).getResultList();
        Map<Long,Person> members=new LinkedHashMap<>();
        assigned.stream().sorted(Comparator.comparing(MessagingController::label,String.CASE_INSENSITIVE_ORDER)).forEach(u->members.put(u.getId(),person(u)));
        enrolled.stream().sorted(Comparator.comparing(MessagingController::label,String.CASE_INSENSITIVE_ORDER)).forEach(u->members.put(u.getId(),person(u)));
        return new ArrayList<>(members.values());
    }
    private int groupMemberCount(Group g){
        Long students=em.createQuery("select count(distinct u.id) from User u, CourseRegistration r where lower(u.username)=lower(r.studentUsername) and u.active=true and u.role=:role and upper(r.semester)=upper(:sem) and upper(r.courseCode)=upper(:code) and upper(r.status) in ('SAVED','CONFIRMED')",Long.class)
            .setParameter("role",Role.STUDENT).setParameter("sem",g.semester()).setParameter("code",g.code()).getSingleResult();
        Long teachers=em.createQuery("select count(distinct u.id) from User u, CourseSection s where lower(u.username)=lower(s.facultyUsername) and u.active=true and u.role=:role and s.active=true and upper(s.semester)=upper(:sem) and upper(s.courseCode)=upper(:code)",Long.class)
            .setParameter("role",Role.FACULTY).setParameter("sem",g.semester()).setParameter("code",g.code()).getSingleResult();
        return Math.toIntExact(students+teachers);
    }
    private List<ChatMessage> latest(String key){
        return em.createQuery("select m from ChatMessage m where m.conversationKey=:key order by m.id desc",ChatMessage.class).setParameter("key",key).setMaxResults(1).getResultList();
    }
    private long unread(User u,String key){
        return em.createQuery("select count(n.id) from ChatMessageNotice n where n.recipientId=:uid and n.conversationKey=:key and n.read=false",Long.class)
            .setParameter("uid",u.getId()).setParameter("key",key).getSingleResult();
    }
    private ThreadView thread(User u,Access a){
        var rows=latest(a.key());
        ChatMessage last=rows.isEmpty()?null:rows.get(0);
        String preview=last==null?null:!last.text.isBlank()?last.text:last.fileName;
        if(preview!=null&&preview.length()>100)preview=preview.substring(0,100);
        if(a.group()!=null){
            Group g=a.group();
            return new ThreadView(a.key(),"COURSE",g.name()==null||g.name().isBlank()?g.code():g.name(),g.code()+" · "+g.semester(),g.code(),g.semester(),null,groupMemberCount(g),preview,last==null?null:last.createdAt,!u.isSuspended(),unread(u,a.key()));
        }
        User peer=a.peer();
        return new ThreadView(a.key(),"DIRECT",label(peer),peer.getUsername()+" · "+peer.getRole(),null,null,person(peer),2,preview,last==null?null:last.createdAt,!u.isSuspended()&&peer.isActive()&&!peer.isSuspended(),unread(u,a.key()));
    }
    @GetMapping("/conversations")
    @Transactional(readOnly=true)
    public List<ThreadView> conversations(@AuthenticationPrincipal UserDetails d){
        User u=actor(d);List<ThreadView> result=new ArrayList<>();
        groups(u).forEach((k,g)->result.add(thread(u,new Access(k,g,null))));
        List<String> dm=em.createQuery("select distinct m.conversationKey from ChatMessage m where m.directRecipientId is not null and (m.senderId=:id or m.directRecipientId=:id)",String.class).setParameter("id",u.getId()).getResultList();
        for(String key:dm){try{result.add(thread(u,access(u,key)));}catch(ResponseStatusException ignored){}}
        result.sort(Comparator.comparing(ThreadView::lastAt,Comparator.nullsLast(Comparator.reverseOrder())).thenComparing(ThreadView::title,String.CASE_INSENSITIVE_ORDER));
        return result;
    }
    // The delivery recipient was eligible at send time AND must still have
    // access now. This prevents a deregistered student from receiving old previews.
    private NoticeInbox inbox(User u,Long before){
        Map<String,Group> myGroups=groups(u);
        Set<String> keys=new HashSet<>(myGroups.keySet());
        List<String> directKeys=em.createQuery("select distinct n.conversationKey from ChatMessageNotice n where n.recipientId=:uid and n.read=false and n.conversationKey like 'direct-%'",String.class)
            .setParameter("uid",u.getId()).getResultList();
        for(String key:directKeys){try{access(u,key);keys.add(key);}catch(ResponseStatusException ignored){}}
        if(keys.isEmpty())return new NoticeInbox(0,Map.of(),List.of(),"0",false);
        List<Object[]> grouped=em.createQuery("select n.conversationKey,count(n.id) from ChatMessageNotice n where n.recipientId=:uid and n.read=false and n.conversationKey in :keys group by n.conversationKey",Object[].class)
            .setParameter("uid",u.getId()).setParameter("keys",keys).getResultList();
        Map<String,Long> counts=new TreeMap<>();
        for(Object[] row:grouped)counts.put((String)row[0],(Long)row[1]);
        long total=counts.values().stream().mapToLong(Long::longValue).sum();
        if(total==0)return new NoticeInbox(0,Map.of(),List.of(),"0",false);
        String clause=before==null?"":" and n.id<:cursor";
        var q=em.createQuery("select n,m from ChatMessageNotice n,ChatMessage m where n.messageId=m.id and n.recipientId=:uid and n.read=false and n.conversationKey in :keys"+clause+" order by n.id desc",Object[].class)
            .setParameter("uid",u.getId()).setParameter("keys",keys);
        if(before!=null)q.setParameter("cursor",before);
        var rows=new ArrayList<>(q.setMaxResults(NOTICE_LIMIT+1).getResultList());
        boolean more=rows.size()>NOTICE_LIMIT;if(more)rows.remove(rows.size()-1);
        List<NoticeView> notices=rows.stream().map(row->{
            ChatMessageNotice n=(ChatMessageNotice)row[0];ChatMessage m=(ChatMessage)row[1];Group g=myGroups.get(n.conversationKey);
            String preview=m.text==null||m.text.isBlank()?m.fileName==null?"New message":"Attachment · "+m.fileName:m.text;
            if(preview.length()>160)preview=preview.substring(0,160);
            String title=g==null?m.senderName:g.name()==null||g.name().isBlank()?g.code():g.name();
            return new NoticeView(n.id,m.id,n.conversationKey,g==null?"DIRECT":"COURSE",title,m.senderName,preview,m.createdAt);
        }).toList();
        // The count and latest IDs change even with concurrent/out-of-order commits.
        String revision=total+":"+Integer.toUnsignedString(Objects.hash(counts,notices.stream().map(NoticeView::id).toList()),36);
        return new NoticeInbox(total,counts,notices,revision,more);
    }
    @GetMapping("/notifications")
    @Transactional(readOnly=true)
    public ResponseEntity<NoticeInbox> notifications(@RequestParam(required=false) Long before,@AuthenticationPrincipal UserDetails d){
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(inbox(actor(d),before));
    }
    @GetMapping("/notifications/wait")
    public ResponseEntity<NoticeInbox> waitNotifications(@RequestParam(required=false) String known,@AuthenticationPrincipal UserDetails d){
        Long uid=reads.execute(status->{em.clear();return actor(d).getId();});
        NoticeSignal signal=noticeSignals.computeIfAbsent(uid,k->new NoticeSignal());
        long observed=signal.generation();
        NoticeInbox current=reads.execute(status->{em.clear();return inbox(actor(d),null);});
        // Do not occupy a database transaction/connection while waiting, and cap
        // concurrent waiting requests on the free server. Clients poll on fallback.
        if(known!=null&&known.length()<128&&known.equals(current.revision())&&waitSlots.tryAcquire()){
            try{signal.awaitChange(observed,8000);}finally{waitSlots.release();}
            current=reads.execute(status->{em.clear();return inbox(actor(d),null);});
        }
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(current);
    }
    private void notifyAfterCommit(Collection<Long> recipients){
        if(recipients.isEmpty())return;
        Set<Long> ids=Set.copyOf(recipients);
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization(){
            @Override public void afterCommit(){for(Long uid:ids){NoticeSignal signal=noticeSignals.get(uid);if(signal!=null)signal.wake();}}
        });
    }
    @PostMapping("/{key}/read")
    @Transactional
    public Map<String,Object> markRead(@PathVariable String key,@RequestBody ReadRequest request,@AuthenticationPrincipal UserDetails d){
        User u=actor(d);access(u,key);
        Long through=request==null?null:request.throughMessageId();
        ChatMessage seen=through==null?null:em.find(ChatMessage.class,through);
        if(seen==null||!key.equals(seen.conversationKey))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Only a message in this conversation can be marked viewed.");
        int marked=em.createQuery("update ChatMessageNotice n set n.read=true where n.recipientId=:uid and n.conversationKey=:key and n.messageId<=:through and n.read=false")
            .setParameter("uid",u.getId()).setParameter("key",key).setParameter("through",through).executeUpdate();
        if(marked>0)notifyAfterCommit(List.of(u.getId()));
        return Map.of("markedRead",marked,"unreadCount",unread(u,key));
    }
    @GetMapping("/search")
    @Transactional(readOnly=true)
    public List<ThreadView> search(@RequestParam String id,@AuthenticationPrincipal UserDetails d){
        User u=actor(d);
        String q=id==null?"":id.trim();
        if(q.isEmpty()||q.length()>160||q.chars().anyMatch(Character::isISOControl))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Enter a valid student or faculty ID.");
        long minute=System.currentTimeMillis()/60000;
        SearchWindow window=searches.compute(u.getId(),(k,v)->v==null||v.minute()!=minute?new SearchWindow(minute,1):new SearchWindow(minute,v.count()+1));
        if(window.count()>20)throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,"Too many searches. Try again in a minute.");
        var candidates=em.createQuery("select u from User u where u.active=true and u.role in (:student,:faculty) and (lower(u.username)=lower(:id) or exists (select s.id from Student s where s.user.id=u.id and lower(s.institutionalId)=lower(:id)) or exists (select f.id from Faculty f where f.user.id=u.id and lower(f.institutionalId)=lower(:id)))",User.class)
            .setParameter("id",q).setParameter("student",Role.STUDENT).setParameter("faculty",Role.FACULTY).setMaxResults(2).getResultList();
        return candidates.stream().filter(p->!p.getId().equals(u.getId())).map(p->thread(u,new Access(dmKey(u.getId(),p.getId()),null,p))).toList();
    }
    @GetMapping("/{key}/members")
    @Transactional(readOnly=true)
    public List<Person> members(@PathVariable String key,@AuthenticationPrincipal UserDetails d){
        User u=actor(d);Access a=access(u,key);
        return a.group()!=null?groupMembers(a.group()):List.of(person(u),person(a.peer()));
    }
    @GetMapping("/{key}/history")
    @Transactional(readOnly=true)
    public History history(@PathVariable String key,@RequestParam(required=false) Long before,@RequestParam(required=false) Long after,@AuthenticationPrincipal UserDetails d){
        User u=actor(d);access(u,key);
        if(before!=null&&after!=null)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Choose one message cursor.");
        String clause=after!=null?" and m.id>:cursor":before!=null?" and m.id<:cursor":"";
        var query=em.createQuery("select m from ChatMessage m where m.conversationKey=:key"+clause+" order by m.id "+(after!=null?"asc":"desc"),ChatMessage.class).setParameter("key",key);
        if(after!=null||before!=null)query.setParameter("cursor",after!=null?after:before);
        List<ChatMessage> rows=new ArrayList<>(query.setMaxResults(PAGE_SIZE+1).getResultList());
        boolean more=rows.size()>PAGE_SIZE;if(more)rows.remove(rows.size()-1);
        if(after==null)Collections.reverse(rows);
        return new History(rows.stream().map(m->view(m,u)).toList(),more);
    }
    private MessageView view(ChatMessage m,User u){
        AttachmentView file=m.fileName==null?null:new AttachmentView(m.id,m.fileName,m.fileType,m.fileSize);
        return new MessageView(m.id,new Person(m.senderId,m.senderUsername,m.senderName,m.senderRole),m.text,m.createdAt,m.senderId.equals(u.getId()),file);
    }
    @PostMapping(value="/{key}/send",consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
    @Transactional
    public MessageView send(@PathVariable String key,@RequestParam(required=false,defaultValue="") String text,@RequestParam(required=false) MultipartFile file,@AuthenticationPrincipal UserDetails d)throws IOException{
        User u=actor(d);Access a=access(u,key);
        if(u.isSuspended()||a.peer()!=null&&(!a.peer().isActive()||a.peer().isSuspended()))throw denied();
        String body=text==null?"":text.strip();
        if(body.length()>4000)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Message is too long.");
        FileData attachment=file==null||file.isEmpty()?null:validateFile(file);
        if(body.isBlank()&&attachment==null)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Type a message or attach a file.");
        // Bound per-account media growth on the free shared database; no unbounded uploads.
        if(attachment!=null){
            Long bytes=em.createQuery("select coalesce(sum(m.fileSize),0) from ChatMessage m where m.senderId=:id and m.createdAt>=:since",Long.class).setParameter("id",u.getId()).setParameter("since",Instant.now().minusSeconds(86400)).getSingleResult();
            if(bytes+attachment.bytes().length>25_000_000)throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,"Daily attachment limit reached.");
        }
        ChatMessage m=new ChatMessage();m.conversationKey=key;m.senderId=u.getId();m.senderUsername=u.getUsername();m.senderName=label(u);m.senderRole=u.getRole().name();m.directRecipientId=a.peer()==null?null:a.peer().getId();m.text=body;m.createdAt=Instant.now();
        if(attachment!=null){m.fileName=attachment.name();m.fileType=attachment.type();m.fileSize=(long)attachment.bytes().length;}
        em.persist(m);em.flush();
        if(attachment!=null){ChatAttachment payload=new ChatAttachment();payload.messageId=m.id;payload.payload=attachment.bytes();em.persist(payload);}
        Set<Long> recipients=new LinkedHashSet<>();
        if(a.group()!=null)groupMembers(a.group()).stream().map(Person::id).filter(id->!id.equals(u.getId())).forEach(recipients::add);
        else if(!a.peer().getId().equals(u.getId()))recipients.add(a.peer().getId());
        for(Long recipient:recipients)em.persist(new ChatMessageNotice(m.id,recipient,key));
        // Persist and fan out together; no event is emitted for rolled-back sends.
        notifyAfterCommit(recipients);
        return view(m,u);
    }
    @GetMapping("/attachments/{id}")
    @Transactional(readOnly=true)
    public ResponseEntity<byte[]> attachment(@PathVariable Long id,@AuthenticationPrincipal UserDetails d){
        User u=actor(d);
        ChatMessage m=em.find(ChatMessage.class,id);
        if(m==null||m.fileName==null)throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        access(u,m.conversationKey);
        ChatAttachment a=em.find(ChatAttachment.class,id);
        if(a==null)throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        return ResponseEntity.ok().contentType(MediaType.parseMediaType(m.fileType)).contentLength(a.payload.length)
            .header(HttpHeaders.CONTENT_DISPOSITION,ContentDisposition.attachment().filename(m.fileName,StandardCharsets.UTF_8).build().toString())
            .header(HttpHeaders.CACHE_CONTROL,"private, no-store").header("X-Content-Type-Options","nosniff").body(a.payload);
    }
    private static boolean prefix(byte[] b,int... bytes){if(b.length<bytes.length)return false;for(int i=0;i<bytes.length;i++)if((b[i]&255)!=bytes[i])return false;return true;}
    private static boolean ascii(byte[] b,int offset,String expected){byte[] v=expected.getBytes(StandardCharsets.US_ASCII);if(b.length<offset+v.length)return false;for(int i=0;i<v.length;i++)if(b[offset+i]!=v[i])return false;return true;}
    private static FileData validateFile(MultipartFile f)throws IOException{
        if(f.getSize()>MAX_FILE)throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE,"Maximum attachment size is 3.5 MB.");
        String raw=Objects.toString(f.getOriginalFilename(),"attachment").replace('\\','/');
        String name=raw.substring(raw.lastIndexOf('/')+1).replaceAll("[\\p{Cntrl}]","").strip();
        if(name.isEmpty()||name.length()>180)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid attachment filename.");
        int dot=name.lastIndexOf('.');String ext=dot<0?"":name.substring(dot+1).toLowerCase(Locale.ROOT);
        byte[] b=f.getBytes();if(b.length==0||b.length>MAX_FILE)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid attachment size.");
        String type=switch(ext){
            case "png" -> prefix(b,137,80,78,71,13,10,26,10)?"image/png":null;
            case "jpg","jpeg" -> prefix(b,255,216,255)?"image/jpeg":null;
            case "gif" -> ascii(b,0,"GIF87a")||ascii(b,0,"GIF89a")?"image/gif":null;
            case "webp" -> ascii(b,0,"RIFF")&&ascii(b,8,"WEBP")?"image/webp":null;
            case "mp4","m4v" -> ascii(b,4,"ftyp")?"video/mp4":null;
            case "mov" -> ascii(b,4,"ftyp")?"video/quicktime":null;
            case "webm" -> prefix(b,26,69,223,163)?(Objects.toString(f.getContentType(),"").startsWith("audio/")?"audio/webm":"video/webm"):null;
            case "m4a" -> ascii(b,4,"ftyp")?"audio/mp4":null;
            case "mp3" -> ascii(b,0,"ID3")||b.length>=2&&(b[0]&255)==255&&(b[1]&224)==224?"audio/mpeg":null;
            case "ogg","oga" -> ascii(b,0,"OggS")?"audio/ogg":null;
            case "wav" -> ascii(b,0,"RIFF")&&ascii(b,8,"WAVE")?"audio/wav":null;
            case "pdf" -> ascii(b,0,"%PDF-")?"application/pdf":null;
            case "docx","xlsx","pptx","zip" -> prefix(b,80,75,3,4)||prefix(b,80,75,5,6)?"application/octet-stream":null;
            case "txt","csv" -> "application/octet-stream";
            default -> null;
        };
        if(type==null)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Unsupported or invalid file. Choose an image, audio, video, PDF, Office document, text or ZIP file.");
        return new FileData(name,type,b);
    }
}
