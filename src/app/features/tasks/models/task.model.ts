export interface Task {
    id: number;
    projectId: number;
    title: string;
    description: string;
    isCompleted: boolean;
    projectName?: string;
}

export interface CreateTaskRequest {
    projectId: number;
    title: string;
    description: string;
    isCompleted: boolean;
}

export interface UpdateTaskRequest {
    projectId: number;
    title: string;
    description: string;
    isCompleted: boolean;
}
