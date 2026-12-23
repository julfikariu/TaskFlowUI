import {
    Component,
    inject,
    input,
    output,
    signal,
} from '@angular/core';
import { finalize } from 'rxjs';

import { Task } from '../models/task.model';
import { TaskService } from '../services/task.service';

@Component({
    selector: 'app-task-delete-dialog',
    imports: [],
    templateUrl: './task-delete-dialog.html',
    styleUrl: './task-delete-dialog.css',
})
export class TaskDeleteDialog {

    private readonly taskService = inject(TaskService);

    readonly task = input.required<Task>();

    readonly cancelled = output<void>();
    readonly deleted = output<void>();

    readonly isDeleting = signal(false);
    readonly errorMessage = signal('');

    confirmDelete(): void {
        this.errorMessage.set('');
        this.isDeleting.set(true);

        this.taskService
            .deleteTask(this.task().id)
            .pipe(
                finalize(() => {
                    this.isDeleting.set(false);
                })
            )
            .subscribe({
                next: () => {
                    this.deleted.emit();
                },

                error: (error) => {
                    console.error(
                        'Failed to delete task:',
                        error
                    );

                    this.errorMessage.set(
                        error?.error?.message ??
                        'Unable to delete task. Please try again.'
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
