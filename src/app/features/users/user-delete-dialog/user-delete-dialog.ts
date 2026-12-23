import {
    Component,
    inject,
    input,
    output,
    signal,
} from '@angular/core';
import { finalize } from 'rxjs';

import { User } from '../models/user.model';
import { UserService } from '../services/user.service';

@Component({
    selector: 'app-user-delete-dialog',
    imports: [],
    templateUrl: './user-delete-dialog.html',
    styleUrl: './user-delete-dialog.css',
    host: {
        '(document:keydown.escape)': 'cancel()',
    },
})
export class UserDeleteDialog {

    private readonly userService = inject(UserService);

    readonly user = input.required<User>();

    readonly cancelled = output<void>();
    readonly deleted = output<string>();

    readonly isDeleting = signal(false);
    readonly errorMessage = signal('');

    onBackdropClick(event: MouseEvent): void {
        if (event.target === event.currentTarget) {
            this.cancel();
        }
    }

    confirmDelete(): void {
        const userId = this.user().id;
        this.errorMessage.set('');
        this.isDeleting.set(true);

        this.userService
            .deleteUser(userId)
            .pipe(
                finalize(() => {
                    this.isDeleting.set(false);
                })
            )
            .subscribe({
                next: () => {
                    this.deleted.emit(userId);
                },

                error: (error) => {
                    console.error(
                        'Failed to delete user:',
                        error
                    );

                    this.errorMessage.set(
                        error?.error?.message ??
                        error?.error?.title ??
                        'Unable to delete user. Please try again.'
                    );
                },
            });
    }

    cancel(): void {
        if (this.isDeleting()) {
            return;
        }

        this.cancelled.emit();
    }
}
