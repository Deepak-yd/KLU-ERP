package com.nexus.backend.messaging;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name="erp_chat_messages", indexes={
    @Index(name="idx_chat_thread_id",columnList="conversation_key,id"),
    @Index(name="idx_chat_sender",columnList="sender_id"),
    @Index(name="idx_chat_recipient",columnList="direct_recipient_id")
})
public class ChatMessage {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY)
    Long id;
    @Column(name="conversation_key",nullable=false,length=192)
    String conversationKey;
    @Column(name="sender_id",nullable=false)
    Long senderId;
    @Column(name="sender_username",nullable=false,length=160)
    String senderUsername;
    @Column(name="sender_name",nullable=false,length=180)
    String senderName;
    @Column(name="sender_role",nullable=false,length=32)
    String senderRole;
    @Column(name="direct_recipient_id")
    Long directRecipientId;
    @Column(name="message_text",nullable=false,length=4000)
    String text;
    @Column(name="created_at",nullable=false)
    Instant createdAt;
    @Column(name="file_name",length=180)
    String fileName;
    @Column(name="file_type",length=120)
    String fileType;
    @Column(name="file_size")
    Long fileSize;
    protected ChatMessage() {}
}
