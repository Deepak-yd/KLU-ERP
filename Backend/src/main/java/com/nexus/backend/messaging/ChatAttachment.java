package com.nexus.backend.messaging;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name="erp_chat_attachments")
public class ChatAttachment {
    @Id
    @Column(name="message_id")
    Long messageId;
    @Basic(fetch=FetchType.LAZY)
    @JdbcTypeCode(SqlTypes.VARBINARY)
    @Column(nullable=false,length=3500000)
    byte[] payload;
    protected ChatAttachment() {}
}
