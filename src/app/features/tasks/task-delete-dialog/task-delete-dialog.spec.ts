import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TaskDeleteDialog } from './task-delete-dialog';

describe('TaskDeleteDialog', () => {
  let component: TaskDeleteDialog;
  let fixture: ComponentFixture<TaskDeleteDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TaskDeleteDialog],
    }).compileComponents();

    fixture = TestBed.createComponent(TaskDeleteDialog);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('task', {
      id: 1,
      projectId: 1,
      title: 'Test Task',
      description: 'Test Description',
      isCompleted: false,
    });
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
