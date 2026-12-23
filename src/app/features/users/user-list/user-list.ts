import { Component, inject, OnInit, signal } from '@angular/core';
import { finalize } from 'rxjs';

import { User } from '../models/user.model';
import { UserService } from '../services/user.service';
import { UserForm } from '../user-form/user-form';
import { UserDeleteDialog } from '../user-delete-dialog/user-delete-dialog';

@Component({
    selector: 'app-user-list',
    imports: [
        UserForm,
        UserDeleteDialog,
    ],
    templateUrl: './user-list.html',
    styleUrl: './user-list.css',
})
export class UserList implements OnInit {

    private readonly userService = inject(UserService);

    readonly users = signal<User[]>([]);
    readonly isLoading = signal(false);
    readonly errorMessage = signal('');
    readonly showUserForm = signal(false);

    readonly selectedUser = signal<User | null>(null);
    readonly showDeleteDialog = signal(false);

    ngOnInit(): void {
        this.loadUsers();
    }

    loadUsers(): void {
        this.isLoading.set(true);
        this.errorMessage.set('');

        this.userService
            .getUsers()
            .pipe(
                finalize(() => {
                    this.isLoading.set(false);
                })
            )
            .subscribe({
                next: (users) => {
                    this.users.set(users);
                },

                error: (error) => {
                    console.error(
                        'Failed to load users:',
                        error
                    );

                    this.errorMessage.set(
                        error?.error?.message ??
                        error?.error?.title ??
                        'Unable to load users. Please try again.'
                    );
                },
            });
    }

    openCreateForm(): void {
        this.selectedUser.set(null);
        this.showUserForm.set(true);
    }

    openEditForm(user: User): void {
        this.selectedUser.set(user);
        this.showUserForm.set(true);
    }

    closeUserForm(): void {
        this.showUserForm.set(false);
        this.selectedUser.set(null);
    }

    onUserSaved(): void {
        this.closeUserForm();
        this.loadUsers();
    }

    openDeleteDialog(user: User): void {
        this.selectedUser.set(user);
        this.showDeleteDialog.set(true);
    }

    closeDeleteDialog(): void {
        this.showDeleteDialog.set(false);
        this.selectedUser.set(null);
    }

    onUserDeleted(deletedUserId: string): void {
        this.closeDeleteDialog();
        this.users.update((users) => users.filter((u) => u.id !== deletedUserId));
    }
}
