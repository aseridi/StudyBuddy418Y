import type { Json } from '@/types/database'

export function emailRemindersOn(prefs: Json | null): boolean {
    if(prefs && typeof prefs ==='object' && !Array.isArray(prefs)) {
        return prefs.email_reminders !== false
    }
    return true
}