package com.nexus.backend.messaging;

import jakarta.persistence.*;

/** One durable delivery per message recipient, created in the message transaction. */
@Entity
@Table(name="erp_chat_message_notices", uniqueConstraints=@UniqueConstraint(name="uk_chat_notice_message_recipient",columnNames={"message_id","recipient_id"}), indexes={
    @Index(name="idx_chat_notice_recipient_unread",columnList="recipient_id,is_read,id"),
    @Index(name="idx_chat_notice_thread_unread",columnList="recipient_id,conversation_key,is_read,message_id")
})
public class ChatMessageNotice {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY)
    Long id;
    @Column(name="message_id",nullable=false)
    Long messageId;
    @Column(name="recipient_id",nullable=false)
    Long recipientId;
    @Column(name="conversation_key",nullable=false,length=192)
    String conversationKey;
    @Column(name="is_read",nullable=false)
    boolean read;
    protected ChatMessageNotice(){}
    ChatMessageNotice(Long messageId,Long recipientId,String conversationKey){
        this.messageId=messageId;this.recipientId=recipientId;this.conversationKey=conversationKey;
    }
}
