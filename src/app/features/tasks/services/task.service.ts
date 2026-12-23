import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import {
    CreateTaskRequest,
    Task,
    UpdateTaskRequest,
} from '../models/task.model';

@Injectable({
    providedIn: 'root',
})
export class TaskService {

    private readonly http = inject(HttpClient);

    private readonly apiUrl = '/api/task';

    getTasks(): Observable<Task[]> {
        return this.http.get<Task[]>(
            this.apiUrl
        );
    }

    getTasksByProject(projectId: number): Observable<Task[]> {
        return this.http.get<Task[]>(
            `/api/projects/${projectId}/tasks`
        );
    }

    getTask(id: number): Observable<Task> {
        return this.http.get<Task>(
            `${this.apiUrl}/${id}`
        );
    }

    createTask(
        data: CreateTaskRequest
    ): Observable<Task> {
        return this.http.post<Task>(
            this.apiUrl,
            data
        );
    }

    updateTask(
        id: number,
        data: UpdateTaskRequest
    ): Observable<Task> {
        return this.http.put<Task>(
            `${this.apiUrl}/${id}`,
            data
        );
    }

    deleteTask(id: number): Observable<void> {
        return this.http.delete<void>(
            `${this.apiUrl}/${id}`
        );
    }
}
