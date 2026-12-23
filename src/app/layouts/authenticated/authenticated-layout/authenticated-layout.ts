import {
    Component,
    DestroyRef,
    ElementRef,
    OnInit,
    computed,
    inject,
    signal,
    viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
    Router,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
} from '@angular/router';
import {
    LucideChevronDown,
    LucideKeyRound,
    LucideLogOut,
    LucideUser,
} from '@lucide/angular';
import { AuthService } from '@src/app/core/services/auth.service';
import { ChangePasswordModal } from '@src/app/features/auth/change-password-modal/change-password-modal';

@Component({
    selector: 'app-authenticated-layout',
    imports: [
        RouterLink,
        RouterLinkActive,
        RouterOutlet,
        LucideChevronDown,
        LucideKeyRound,
        LucideLogOut,
        LucideUser,
        ChangePasswordModal,
    ],
    templateUrl: './authenticated-layout.html',
    styleUrl: './authenticated-layout.css',
    host: {
        '(document:click)': 'onDocumentClick($event)',
        '(document:keydown.escape)': 'onEscapeKey()',
    },
})
export class AuthenticatedLayout implements OnInit {
    private readonly authService = inject(AuthService);
    private readonly router = inject(Router);
    private readonly destroyRef = inject(DestroyRef);

    private readonly profileMenuRef = viewChild<ElementRef<HTMLElement>>('profileMenu');

    readonly currentUser = this.authService.currentUser;
    readonly isLoadingUser = this.authService.isLoadingUser;
    readonly userInitial = this.authService.userInitial;

    readonly isMenuOpen = signal(false);
    readonly showChangePasswordModal = signal(false);

    readonly avatarTooltip = computed(() => {
        const user = this.currentUser();
        if (!user) {
            return this.isLoadingUser() ? 'Loading profile...' : 'Account';
        }
        return user.userName || user.email || 'Account';
    });

    ngOnInit(): void {
        if (this.authService.isAuthenticated()) {
            this.authService
                .loadCurrentUser()
                .pipe(takeUntilDestroyed(this.destroyRef))
                .subscribe({
                    error: () => {
                        // Error state is cleared in AuthService; 401 is handled by authInterceptor.
                    },
                });
        }
    }

    toggleMenu(): void {
        this.isMenuOpen.update((open) => !open);
    }

    closeMenu(): void {
        this.isMenuOpen.set(false);
    }

    onDocumentClick(event: MouseEvent): void {
        if (!this.isMenuOpen()) {
            return;
        }

        const target = event.target as Node | null;
        const menuElement = this.profileMenuRef()?.nativeElement;

        if (target && menuElement && !menuElement.contains(target)) {
            this.closeMenu();
        }
    }

    onEscapeKey(): void {
        if (this.isMenuOpen()) {
            this.closeMenu();
        }
    }

    openChangePasswordModal(): void {
        this.closeMenu();
        this.showChangePasswordModal.set(true);
    }

    closeChangePasswordModal(): void {
        this.showChangePasswordModal.set(false);
    }

    logout(): void {
        this.closeMenu();
        this.authService.logout();
        this.router.navigate(['/login']);
    }
}