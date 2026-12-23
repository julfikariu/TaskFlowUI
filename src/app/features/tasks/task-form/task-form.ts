import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import {
    FormControl,
    FormGroup,
    ReactiveFormsModule,
    Validators,
} from '@angular/forms';
import { finalize } from 'rxjs';

import { Project } from '../../projects/models/project.model';
import { ProjectService } from '../../projects/services/project.service';
import { Task } from '../models/task.model';
import { TaskService } from '../services/task.service';

@Component({
    selector: 'app-task-form',
    imports: [
        ReactiveFormsModule,
    ],
    templateUrl: './task-form.html',
    styleUrl: './task-form.css',
})
export class TaskForm implements OnInit {

    private readonly taskService = inject(TaskService);
    private readonly projectService = inject(ProjectService);

    readonly task = input<Task | null>(null);

    readonly taskSaved = output<void>();
    readonly closed = output<void>();

    readonly projects = signal<Project[]>([]);
    readonly isLoadingProjects = signal(false);
    readonly isSubmitting = signal(false);
    readonly errorMessage = signal('');
    readonly isEditMode = signal(false);

    readonly taskForm = new FormGroup({
        projectId: new FormControl<number | null>(null, {
            validators: [
                Validators.required,
            ],
        }),

        title: new FormControl('', {
            nonNullable: true,
            validators: [
                Validators.required,
                Validators.minLength(3),
                Validators.maxLength(100),
            ],
        }),

        description: new FormControl('', {
            nonNullable: true,
            validators: [
                Validators.required,
                Validators.maxLength(1000),
            ],
        }),

        isCompleted: new FormControl(false, {
            nonNullable: true,
        }),
    });

    ngOnInit(): void {
        this.loadProjects();

        const task = this.task();

        if (!task) {
            return;
        }

        this.isEditMode.set(true);

        this.taskForm.patchValue({
            projectId: task.projectId,
            title: task.title,
            description: task.description,
            isCompleted: task.isCompleted,
        });
    }

    private loadProjects(): void {
        this.isLoadingProjects.set(true);

        this.projectService
            .getProjects()
            .pipe(
                finalize(() => {
                    this.isLoadingProjects.set(false);
                })
            )
            .subscribe({
                next: (projects) => {
                    this.projects.set(projects);

                    const task = this.task();
                    if (task) {
                        this.taskForm.controls.projectId.setValue(task.projectId);
                    }
                },

                error: (error) => {
                    console.error(
                        'Failed to load projects:',
                        error
                    );

                    this.errorMessage.set(
                        error?.error?.message ??
                        'Unable to load projects.'
                    );
                },
            });
    }

    onSubmit(): void {
        this.errorMessage.set('');

        if (this.taskForm.invalid) {
            this.taskForm.markAllAsTouched();
            return;
        }

        const value = this.taskForm.getRawValue();

        if (value.projectId === null) {
            this.taskForm.controls.projectId.markAsTouched();
            return;
        }

        this.isSubmitting.set(true);

        const task = this.task();
        const payload = {
            projectId: Number(value.projectId),
            title: value.title,
            description: value.description,
            isCompleted: value.isCompleted,
        };

        const request = task
            ? this.taskService.updateTask(task.id, payload)
            : this.taskService.createTask(payload);

        request
            .pipe(
                finalize(() => {
                    this.isSubmitting.set(false);
                })
            )
            .subscribe({
                next: () => {
                    this.taskForm.reset();
                    this.taskSaved.emit();
                },

                error: (error) => {
                    const action = task ? 'update' : 'create';

                    console.error(
                        `Failed to ${action} task:`,
                        error
                    );

                    const validationErrors = error?.error?.errors
                        ? Object.values(error.error.errors).flat().filter(Boolean)
                        : [];

                    this.errorMessage.set(
                        validationErrors.length > 0
                            ? validationErrors.join(' ')
                            : error?.error?.message ??
                              error?.error?.title ??
                              `Unable to ${action} task.`
                    );
                },
            });
    }

    close(): void {
        if (this.isSubmitting()) {
            return;
        }

        this.closed.emit();
    }
}
