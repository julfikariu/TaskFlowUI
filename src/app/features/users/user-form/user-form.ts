import {
    Component,
    computed,
    inject,
    input,
    OnInit,
    output,
    signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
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

import { Role } from '../../roles/models/role.model';
import { RoleService } from '../../roles/services/role.service';
import {
    CreateUserRequest,
    UpdateUserRequest,
    User,
} from '../models/user.model';
import { UserService } from '../services/user.service';

const passwordMatchValidator: ValidatorFn = (
    control: AbstractControl
): ValidationErrors | null => {
    const password = control.get('password');
    const confirmPassword = control.get('confirmPassword');

    if (!password || !confirmPassword || password.disabled || confirmPassword.disabled) {
        return null;
    }

    if (!confirmPassword.value) {
        return null;
    }

    return password.value === confirmPassword.value
        ? null
        : { passwordMismatch: true };
};

const passwordStrengthValidator: ValidatorFn = (
    control: AbstractControl
): ValidationErrors | null => {
    const value: string = control.value || '';
    if (!value) {
        return null;
    }

    const hasUpperCase = /[A-Z]/.test(value);
    const hasLowerCase = /[a-z]/.test(value);
    const hasNumeric = /[0-9]/.test(value);
    const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(value);
    const isValidLength = value.length >= 8;

    const passwordValid =
        hasUpperCase &&
        hasLowerCase &&
        hasNumeric &&
        hasSpecial &&
        isValidLength;

    return !passwordValid
        ? {
            passwordStrength: {
                hasUpperCase,
                hasLowerCase,
                hasNumeric,
                hasSpecial,
                isValidLength,
            },
        }
        : null;
};

@Component({
    selector: 'app-user-form',
    imports: [
        ReactiveFormsModule,
        LucideEye,
        LucideEyeOff,
    ],
    templateUrl: './user-form.html',
    styleUrl: './user-form.css',
    host: {
        '(document:keydown.escape)': 'onEscapeKey()',
    },
})
export class UserForm implements OnInit {

    private readonly userService = inject(UserService);
    private readonly roleService = inject(RoleService);

    readonly user = input<User | null>(null);

    readonly userSaved = output<void>();
    readonly closed = output<void>();

    readonly roles = signal<Role[]>([]);
    readonly isLoadingRoles = signal(false);
    readonly rolesErrorMessage = signal('');

    readonly isSubmitting = signal(false);
    readonly errorMessage = signal('');
    readonly isEditMode = signal(false);

    readonly showPassword = signal(false);
    readonly showConfirmPassword = signal(false);

    readonly userForm = new FormGroup(
        {
            fullName: new FormControl('', {
                nonNullable: true,
                validators: [Validators.required],
            }),

            email: new FormControl('', {
                nonNullable: true,
                validators: [
                    Validators.required,
                    Validators.email,
                ],
            }),

            password: new FormControl('', {
                nonNullable: true,
                validators: [
                    Validators.required,
                    passwordStrengthValidator,
                ],
            }),

            confirmPassword: new FormControl('', {
                nonNullable: true,
                validators: [Validators.required],
            }),

            role: new FormControl('', {
                nonNullable: true,
                validators: [Validators.required],
            }),
        },
        { validators: passwordMatchValidator }
    );

    readonly passwordValue = toSignal(
        this.userForm.controls.password.valueChanges,
        { initialValue: '' }
    );

    readonly hasMinLength = computed(() => this.passwordValue().length >= 8);
    readonly hasUpper = computed(() => /[A-Z]/.test(this.passwordValue()));
    readonly hasLower = computed(() => /[a-z]/.test(this.passwordValue()));
    readonly hasNumber = computed(() => /[0-9]/.test(this.passwordValue()));
    readonly hasSpecial = computed(() => /[!@#$%^&*(),.?":{}|<>]/.test(this.passwordValue()));

    readonly isPasswordStrong = computed(() =>
        this.hasMinLength() &&
        this.hasUpper() &&
        this.hasLower() &&
        this.hasNumber() &&
        this.hasSpecial()
    );

    ngOnInit(): void {
        const user = this.user();

        if (user) {
            this.isEditMode.set(true);

            this.userForm.controls.password.clearValidators();
            this.userForm.controls.password.disable();

            this.userForm.controls.confirmPassword.clearValidators();
            this.userForm.controls.confirmPassword.disable();

            this.userForm.patchValue({
                fullName: user.fullName ?? '',
                email: user.email ?? '',
            });

            this.userForm.updateValueAndValidity();
        }

        this.loadRoles();
    }

    loadRoles(): void {
        this.isLoadingRoles.set(true);
        this.rolesErrorMessage.set('');
        this.userForm.controls.role.disable();

        this.roleService
            .getRoles()
            .pipe(
                finalize(() => {
                    this.isLoadingRoles.set(false);
                })
            )
            .subscribe({
                next: (roles) => {
                    this.roles.set(roles);

                    if (roles.length > 0) {
                        this.userForm.controls.role.enable();
                        this.preselectUserRole(roles);
                    } else {
                        this.rolesErrorMessage.set('No roles are available.');
                    }
                },
                error: (error) => {
                    console.error('Failed to load roles:', error);
                    this.roles.set([]);
                    this.rolesErrorMessage.set(
                        error?.error?.message ??
                        error?.error?.detail ??
                        error?.error?.title ??
                        'Unable to load roles. Please try again.'
                    );
                },
            });
    }

    togglePasswordVisibility(): void {
        this.showPassword.update((visible) => !visible);
    }

    toggleConfirmPasswordVisibility(): void {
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
        this.clearServerErrors();

        if (this.isLoadingRoles()) {
            return;
        }

        if (this.userForm.controls.role.disabled) {
            this.userForm.controls.role.markAsTouched();
            if (!this.rolesErrorMessage()) {
                this.rolesErrorMessage.set('Please wait for roles to load and select a role.');
            }
            return;
        }

        if (this.userForm.invalid) {
            this.userForm.markAllAsTouched();
            return;
        }

        this.isSubmitting.set(true);

        const value = this.userForm.getRawValue();
        const roles = value.role ? [value.role] : [];
        const existingUser = this.user();

        if (existingUser) {
            const payload: UpdateUserRequest = {
                fullName: value.fullName.trim(),
                email: value.email.trim(),
                roles,
            };

            this.userService
                .updateUser(existingUser.id, payload)
                .pipe(
                    finalize(() => {
                        this.isSubmitting.set(false);
                    })
                )
                .subscribe({
                    next: () => {
                        this.userForm.reset();
                        this.userSaved.emit();
                    },
                    error: (error) => {
                        this.handleServerError(error, 'update');
                    },
                });

            return;
        }

        const payload: CreateUserRequest = {
            fullName: value.fullName.trim(),
            email: value.email.trim(),
            password: value.password,
            confirmPassword: value.confirmPassword,
            roles,
        };

        this.userService
            .createUser(payload)
            .pipe(
                finalize(() => {
                    this.isSubmitting.set(false);
                })
            )
            .subscribe({
                next: () => {
                    this.userForm.reset();
                    this.userSaved.emit();
                },
                error: (error) => {
                    this.handleServerError(error, 'create');
                },
            });
    }

    close(): void {
        if (this.isSubmitting()) {
            return;
        }

        this.closed.emit();
    }

    private preselectUserRole(roles: Role[]): void {
        const existingUser = this.user();
        if (!existingUser?.roles || existingUser.roles.length === 0) {
            return;
        }

        const userRoleNames = new Set(
            existingUser.roles.map((name) => name.trim().toLowerCase())
        );

        const matchedRole = roles.find((role) =>
            userRoleNames.has(role.name.trim().toLowerCase())
        );

        if (matchedRole) {
            this.userForm.controls.role.setValue(matchedRole.name);
        }
    }

    private clearServerErrors(): void {
        for (const control of Object.values(this.userForm.controls)) {
            if (!control.hasError('serverError')) {
                continue;
            }

            const { serverError, ...remainingErrors } = control.errors ?? {};
            control.setErrors(
                Object.keys(remainingErrors).length > 0
                    ? remainingErrors
                    : null
            );
        }
    }

    private handleServerError(error: any, action: 'create' | 'update'): void {
        console.error(`Failed to ${action} user:`, error);

        const fieldErrors = error?.error?.errors;

        if (fieldErrors && typeof fieldErrors === 'object') {
            const controlMap: Record<string, FormControl<string>> = {
                fullname: this.userForm.controls.fullName,
                email: this.userForm.controls.email,
                password: this.userForm.controls.password,
                confirmpassword: this.userForm.controls.confirmPassword,
                confirm_password: this.userForm.controls.confirmPassword,
                role: this.userForm.controls.role,
                roles: this.userForm.controls.role,
                roleid: this.userForm.controls.role,
                roleids: this.userForm.controls.role,
            };

            const unmappedMessages: string[] = [];

            for (const [rawField, rawMessages] of Object.entries(fieldErrors)) {
                const messages = (Array.isArray(rawMessages) ? rawMessages : [rawMessages])
                    .map((msg) => String(msg).trim())
                    .filter(Boolean);

                if (messages.length === 0) {
                    continue;
                }

                const normalizedKey = rawField.replace(/^\$\./, '').toLowerCase();
                const control = controlMap[normalizedKey];

                if (control && control.enabled) {
                    const existingServerError = control.getError('serverError');
                    const combinedMessage = existingServerError
                        ? `${existingServerError} ${messages.join(' ')}`
                        : messages.join(' ');

                    control.setErrors({
                        ...control.errors,
                        serverError: combinedMessage,
                    });
                    control.markAsTouched();
                } else {
                    unmappedMessages.push(...messages);
                }
            }

            if (unmappedMessages.length > 0) {
                this.errorMessage.set(unmappedMessages.join(' '));
            } else if (Object.keys(fieldErrors).length === 0) {
                this.errorMessage.set(
                    error?.error?.message ??
                    error?.error?.detail ??
                    error?.error?.title ??
                    `Unable to ${action} user. Please try again.`
                );
            }

            return;
        }

        this.errorMessage.set(
            error?.error?.message ??
            error?.error?.detail ??
            error?.error?.title ??
            `Unable to ${action} user. Please try again.`
        );
    }
}
