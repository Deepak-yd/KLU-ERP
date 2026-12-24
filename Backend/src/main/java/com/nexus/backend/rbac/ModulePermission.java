package com.nexus.backend.rbac;

import com.nexus.backend.model.DataScope;
import com.nexus.backend.model.PermissionAction;

import java.util.Collections;
import java.util.EnumSet;
import java.util.Set;

public record ModulePermission(
        Set<PermissionAction> actions,
        DataScope scope,
        String note
) {
    public static ModulePermission of(DataScope scope, PermissionAction... actions) {
        EnumSet<PermissionAction> set = actions.length == 0
                ? EnumSet.noneOf(PermissionAction.class)
                : EnumSet.of(actions[0], actions);
        return new ModulePermission(Collections.unmodifiableSet(set), scope, null);
    }

    public static ModulePermission of(DataScope scope, String note, PermissionAction... actions) {
        EnumSet<PermissionAction> set = actions.length == 0
                ? EnumSet.noneOf(PermissionAction.class)
                : EnumSet.of(actions[0], actions);
        return new ModulePermission(Collections.unmodifiableSet(set), scope, note);
    }

    public boolean allows(PermissionAction action) {
        return actions.contains(action);
    }

    public ModulePermission merge(ModulePermission other) {
        EnumSet<PermissionAction> mergedActions = EnumSet.noneOf(PermissionAction.class);
        mergedActions.addAll(this.actions);
        mergedActions.addAll(other.actions);
        DataScope widerScope = this.scope.ordinal() >= other.scope.ordinal() ? this.scope : other.scope;
        String mergedNote = this.note != null ? this.note : other.note;
        return new ModulePermission(Collections.unmodifiableSet(mergedActions), widerScope, mergedNote);
    }
}
