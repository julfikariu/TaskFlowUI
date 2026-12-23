import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';

import { AuthenticatedLayout } from './authenticated-layout';
import { AuthService } from '@src/app/core/services/auth.service';
import { TokenStorageService } from '@src/app/core/services/token-storage.service';
import { environment } from '@environments/environment';

describe('AuthenticatedLayout', () => {
  let component: AuthenticatedLayout;
  let fixture: ComponentFixture<AuthenticatedLayout>;
  let httpMock: HttpTestingController;
  let authService: AuthService;
  let tokenStorage: TokenStorageService;
  let router: Router;

  beforeEach(async () => {
    localStorage.clear();

    await TestBed.configureTestingModule({
      imports: [AuthenticatedLayout],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    tokenStorage = TestBed.inject(TokenStorageService);
    tokenStorage.setToken('header.' + btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 })) + '.sig');

    authService = TestBed.inject(AuthService);
    authService.isAuthenticated.set(true);

    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);

    fixture = TestBed.createComponent(AuthenticatedLayout);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('should create and load current user profile', () => {
    const req = httpMock.expectOne(`${environment.apiUrl}/Auth/me`);
    expect(req.request.method).toBe('GET');

    req.flush({
      userName: 'julfikar',
      email: 'julfikar@example.com',
      roles: ['Admin', 'User'],
    });
    fixture.detectChanges();

    expect(component).toBeTruthy();
    expect(component.userInitial()).toBe('J');
    expect(fixture.nativeElement.textContent).toContain('J');
  });

  it('should fall back to email initial when userName is empty', () => {
    const req = httpMock.expectOne(`${environment.apiUrl}/Auth/me`);
    req.flush({
      userName: '   ',
      email: 'alice@example.com',
      roles: ['User'],
    });
    fixture.detectChanges();

    expect(component.userInitial()).toBe('A');
  });

  it('should toggle dropdown, display user details, and dismiss on Escape and outside click', () => {
    const req = httpMock.expectOne(`${environment.apiUrl}/Auth/me`);
    req.flush({
      userName: 'alice',
      email: 'alice@example.com',
      roles: ['Manager'],
    });
    fixture.detectChanges();

    const trigger: HTMLButtonElement = fixture.nativeElement.querySelector('header button[aria-haspopup="menu"]');
    trigger.click();
    fixture.detectChanges();

    expect(component.isMenuOpen()).toBe(true);
    const menuText = fixture.nativeElement.querySelector('[role="menu"]')?.textContent ?? '';
    expect(menuText).toContain('alice');
    expect(menuText).toContain('alice@example.com');
    expect(menuText).toContain('Manager');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(component.isMenuOpen()).toBe(false);

    trigger.click();
    fixture.detectChanges();
    expect(component.isMenuOpen()).toBe(true);

    document.body.click();
    fixture.detectChanges();
    expect(component.isMenuOpen()).toBe(false);
  });

  it('should open Change Password modal from dropdown', () => {
    httpMock.expectOne(`${environment.apiUrl}/Auth/me`).flush({
      userName: 'alice',
      email: 'alice@example.com',
      roles: [],
    });
    fixture.detectChanges();

    component.toggleMenu();
    fixture.detectChanges();

    const buttons: HTMLButtonElement[] = Array.from(
      fixture.nativeElement.querySelectorAll('[role="menuitem"]')
    );
    const changePasswordBtn = buttons.find((btn) =>
      btn.textContent?.includes('Change Password')
    );
    changePasswordBtn?.click();
    fixture.detectChanges();

    expect(component.isMenuOpen()).toBe(false);
    expect(component.showChangePasswordModal()).toBe(true);
    expect(fixture.nativeElement.querySelector('app-change-password-modal')).toBeTruthy();
  });

  it('should logout and navigate to /login', () => {
    httpMock.expectOne(`${environment.apiUrl}/Auth/me`).flush({
      userName: 'alice',
      email: 'alice@example.com',
      roles: ['User'],
    });
    fixture.detectChanges();

    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    component.toggleMenu();
    fixture.detectChanges();

    const buttons: HTMLButtonElement[] = Array.from(
      fixture.nativeElement.querySelectorAll('[role="menuitem"]')
    );
    const logoutBtn = buttons.find((btn) => btn.textContent?.includes('Logout'));
    logoutBtn?.click();

    expect(authService.isAuthenticated()).toBe(false);
    expect(authService.currentUser()).toBeNull();
    expect(tokenStorage.getToken()).toBeNull();
    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
  });
});
