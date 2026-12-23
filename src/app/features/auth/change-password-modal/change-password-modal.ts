import { Component, inject, output, signal } from '@angular/core';
import {
    AbstractControl,
    FormControl,
    FormGroup,
    ReactiveFormsModule,
    ValidationErrors,
    ValidatorFn,
    Validators,
} from '@angular/forms';
import { finalize } from 'rxjs';
import { LucideEye, LucideEyeOff } from '@lucide/angular';

import { AuthService } from '@src/app/core/services/auth.service';

const passwordsMatchValidator: ValidatorFn = (
    control: AbstractControl
): ValidationErrors | null => {
    const newPassword = control.get('newPassword')?.value;
    const confirmNewPassword = control.get('confirmNewPassword')?.value;

    if (!confirmNewPassword) {
        return null;
    }

    return newPassword === confirmNewPassword
        ? null
        : { passwordMismatch: true };
};

@Component({
    selector: 'app-change-password-modal',
    imports: [
        ReactiveFormsModule,
        LucideEye,
        LucideEyeOff,
    ],
    templateUrl: './change-password-modal.html',
    styleUrl: './change-password-modal.css',
    host: {
        '(document:keydown.escape)': 'onEscapeKey()',
    },
})
export class ChangePasswordModal {
    private readonly authService = inject(AuthService);

    readonly closed = output<void>();
    readonly passwordChanged = output<void>();

    readonly isSubmitting = signal(false);
    readonly errorMessage = signal('');
    readonly successMessage = signal('');

    readonly showCurrentPassword = signal(false);
    readonly showNewPassword = signal(false);
    readonly showConfirmPassword = signal(false);

    readonly changePasswordForm = new FormGroup(
        {
            currentPassword: new FormControl('', {
                nonNullable: true,
                validators: [Validators.required],
            }),
            newPassword: new FormControl('', {
                nonNullable: true,
                validators: [
                    Validators.required,
                    Validators.minLength(6),
                ],
            }),
            confirmNewPassword: new FormControl('', {
                nonNullable: true,
                validators: [Validators.required],
            }),
        },
        {
            validators: [passwordsMatchValidator],
        }
    );

    toggleCurrentPassword(): void {
        this.showCurrentPassword.update((visible) => !visible);
    }

    toggleNewPassword(): void {
        this.showNewPassword.update((visible) => !visible);
    }

    toggleConfirmPassword(): void {
        this.showConfirmPassword.update((visible) => !visible);
    }

    onEscapeKey(): void {
        this.close();
    }

    onBackdropClick(event: MouseEvent): void {
        if (event.target === event.currentTarget) {
            this.close();
        }
    }

    onSubmit(): void {
        this.errorMessage.set('');
        this.successMessage.set('');

        if (this.changePasswordForm.invalid) {
            this.changePasswordForm.markAllAsTouched();
            return;
        }

        const value = this.changePasswordForm.getRawValue();
        this.isSubmitting.set(true);

        this.authService
            .changePassword(value)
            .pipe(
                finalize(() => {
                    this.isSubmitting.set(false);
                })
            )
            .subscribe({
                next: () => {
                    this.changePasswordForm.reset();
                    this.successMessage.set('Your password has been updated.');
                    this.passwordChanged.emit();
                },
                error: (error) => {
                    const validationErrors = error?.error?.errors
                        ? Object.values(error.error.errors).flat().filter(Boolean)
                        : [];

                    this.errorMessage.set(
                        validationErrors.length > 0
                            ? validationErrors.join(' ')
                            : error?.error?.message ??
                              error?.error?.title ??
                              'Unable to change password. Please try again.'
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
