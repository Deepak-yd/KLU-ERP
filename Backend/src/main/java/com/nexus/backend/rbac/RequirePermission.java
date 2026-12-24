package com.nexus.backend.rbac;

import com.nexus.backend.model.DutyTagType;
import com.nexus.backend.model.ErpModule;
import com.nexus.backend.model.PermissionAction;
import com.nexus.backend.model.ServiceModuleScope;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

@Target({ElementType.METHOD, ElementType.TYPE})
@Retention(RetentionPolicy.RUNTIME)
public @interface RequirePermission {
    ErpModule module();
    PermissionAction action();
    DutyTagType[] requiredAnyDutyTag() default {};
    ServiceModuleScope[] requiredServiceScope() default {};
}
