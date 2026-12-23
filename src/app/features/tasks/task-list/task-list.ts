import { Component, inject, OnInit, signal } from '@angular/core';
import { finalize } from 'rxjs';

import { Task } from '../models/task.model';
import { TaskService } from '../services/task.service';
import { TaskForm } from '../task-form/task-form';
import { TaskDeleteDialog } from '../task-delete-dialog/task-delete-dialog';

@Component({
    selector: 'app-task-list',
    imports: [
        TaskForm,
        TaskDeleteDialog,
    ],
    templateUrl: './task-list.html',
    styleUrl: './task-list.css',
})
export class TaskList implements OnInit {

    private readonly taskService = inject(TaskService);

    readonly tasks = signal<Task[]>([]);
    readonly isLoading = signal(false);
    readonly errorMessage = signal('');
    readonly showCreateForm = signal(false);

    readonly selectedTask = signal<Task | null>(null);
    readonly showDeleteDialog = signal(false);

    ngOnInit(): void {
        this.loadTasks();
    }

    loadTasks(): void {
        this.isLoading.set(true);
        this.errorMessage.set('');

        this.taskService
            .getTasks()
            .pipe(
                finalize(() => {
                    this.isLoading.set(false);
                })
            )
            .subscribe({
                next: (tasks) => {
                    this.tasks.set(tasks);
                },

                error: (error) => {
                    console.error(
                        'Failed to load tasks:',
                        error
                    );

                    this.errorMessage.set(
                        error?.error?.message ??
                        'Unable to load tasks. Please try again.'
                    );
                },
            });
    }

    openCreateForm(): void {
        this.selectedTask.set(null);
        this.showCreateForm.set(true);
    }

    openEditForm(task: Task): void {
        this.selectedTask.set(task);
        this.showCreateForm.set(true);
    }

    closeTaskForm(): void {
        this.showCreateForm.set(false);
        this.selectedTask.set(null);
    }

    onTaskSaved(): void {
        this.closeTaskForm();
        this.loadTasks();
    }

    openDeleteDialog(task: Task): void {
        this.selectedTask.set(task);
        this.showDeleteDialog.set(true);
    }

    closeDeleteDialog(): void {
        this.showDeleteDialog.set(false);
        this.selectedTask.set(null);
    }

    onTaskDeleted(): void {
        this.closeDeleteDialog();
        this.loadTasks();
    }
}
