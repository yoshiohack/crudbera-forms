import { createForm } from '@crudbera/form';
function getPath(source, path) {
    if (path === '') {
        return source;
    }
    return path.split('.').reduce((acc, key) => {
        if (acc === null || acc === undefined) {
            return undefined;
        }
        return acc[key];
    }, source);
}
function deepEqual(a, b) {
    if (Object.is(a, b)) {
        return true;
    }
    if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) {
        return false;
    }
    if (Array.isArray(a) !== Array.isArray(b)) {
        return false;
    }
    const aKeys = Object.keys(a);
    const bKeys = Object.keys(b);
    if (aKeys.length !== bKeys.length) {
        return false;
    }
    return aKeys.every((key) => Object.prototype.hasOwnProperty.call(b, key) &&
        deepEqual(a[key], b[key]));
}
export function createFormRune(options) {
    const form = createForm(options);
    let values = $state(form.getValues());
    let errors = $state(form.errors);
    let isDirty = $state(form.isDirty);
    let isValid = $state(form.isValid);
    let isValidating = $state(form.isValidating);
    let isSubmitting = $state(form.isSubmitting);
    let isLoading = $state(form.isLoading);
    let submitCount = $state(form.submitCount);
    const unsubscribe = form.subscribe(() => {
        values = form.getValues();
        errors = form.errors;
        isDirty = form.isDirty;
        isValid = form.isValid;
        isValidating = form.isValidating;
        isSubmitting = form.isSubmitting;
        isLoading = form.isLoading;
        submitCount = form.submitCount;
    });
    function field(path) {
        const handle = form.register(path);
        return {
            name: path,
            get value() {
                return getPath(values, path);
            },
            set value(next) {
                form.setValue(path, next);
            },
            get error() {
                return errors[path];
            },
            get isDirty() {
                return !deepEqual(getPath(values, path), getPath(form.getInitialValues(), path));
            },
            get isTouched() {
                return handle.isTouched;
            },
            get isValid() {
                return !(path in errors);
            }
        };
    }
    return {
        form,
        get values() {
            return values;
        },
        get errors() {
            return errors;
        },
        get formState() {
            return { isDirty, isValid, isValidating, isSubmitting, isLoading, submitCount };
        },
        field,
        register: field,
        submit: () => form.submit(),
        reset: () => form.reset(),
        destroy: unsubscribe
    };
}
