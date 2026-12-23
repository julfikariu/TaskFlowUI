import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '@environments/environment';
import { UserDeleteDialog } from './user-delete-dialog';
import { User } from '../models/user.model';

describe('UserDeleteDialog', () => {
    let component: UserDeleteDialog;
    let fixture: ComponentFixture<UserDeleteDialog>;
    let httpTesting: HttpTestingController;

    const apiUrl = `${environment.apiUrl}/users`;
    const mockUser: User = {
        id: 'u-1',
        fullName: 'Alice Smith',
        email: 'alice@example.com',
        userName: 'alice@example.com',
        roles: ['Admin'],
    };

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [UserDeleteDialog],
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
            ],
        }).compileComponents();

        httpTesting = TestBed.inject(HttpTestingController);
        fixture = TestBed.createComponent(UserDeleteDialog);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('user', mockUser);
        fixture.detectChanges();
    });

    afterEach(() => {
        httpTesting.verify();
    });

    it('should call DELETE and emit deleted user id', () => {
        let emittedId: string | undefined;
        component.deleted.subscribe((id) => {
            emittedId = id;
        });

        component.confirmDelete();

        const req = httpTesting.expectOne(`${apiUrl}/u-1`);
        expect(req.request.method).toBe('DELETE');
        req.flush(null, { status: 204, statusText: 'No Content' });

        expect(emittedId).toBe('u-1');
    });
});
