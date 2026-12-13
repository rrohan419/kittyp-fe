import React, { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, Bell, Calendar, Loader2, RefreshCw, Syringe, UtensilsCrossed } from 'lucide-react';
import { toast } from 'sonner';
import {
  fetchNotificationPreferences,
  NotificationPreference,
  NotificationType,
  notificationKeys,
  updateNotificationPreferences,
} from '@/services/notificationService';
import { firebaseService } from '@/services/firebase.service';

interface PreferenceDefinition {
  type: NotificationType;
  title: string;
  description: string;
  icon: React.ReactNode;
  enabled: boolean;
  category: 'health' | 'food' | 'activity';
}

const PREFERENCE_DEFINITIONS: PreferenceDefinition[] = [
  {
    type: 'VACCINATION_DUE',
    title: 'Vaccination Reminders',
    description: 'Get notified 7 days before vaccinations are due',
    icon: <Syringe className="h-4 w-4" />,
    enabled: true,
    category: 'health',
  },
  {
    type: 'APPOINTMENT_REMINDER',
    title: 'Vet Appointments',
    description: 'Reminder 1 day before scheduled visits',
    icon: <Calendar className="h-4 w-4" />,
    enabled: true,
    category: 'health',
  },
  {
    type: 'FOOD_REMINDER',
    title: 'Feeding Time',
    description: 'Daily reminders for meal times',
    icon: <UtensilsCrossed className="h-4 w-4" />,
    enabled: false,
    category: 'food',
  },
  {
    type: 'MISSED_NUTRITION_LOG',
    title: 'Missed Nutrition Log',
    description: 'Reminder if you have not logged nutrition for 24 hours',
    icon: <AlertCircle className="h-4 w-4" />,
    enabled: true,
    category: 'activity',
  },
];

const SECTIONS = [
  { id: 'health', title: 'Health & Medical' },
  { id: 'food', title: 'Feeding & Nutrition' },
  { id: 'activity', title: 'Activity & Engagement' },
] as const;

export const NotificationSettings: React.FC<{ petUuid: string }> = ({ petUuid }) => {
  const queryClient = useQueryClient();
  const [values, setValues] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(PREFERENCE_DEFINITIONS.map((item) => [item.type, item.enabled]))
  );

  const preferencesQuery = useQuery({
    queryKey: notificationKeys.preferences(petUuid),
    queryFn: () => fetchNotificationPreferences(petUuid),
    staleTime: 60_000,
    retry: 1,
  });

  useEffect(() => {
    if (!preferencesQuery.data) return;
    const saved = new Map(
      preferencesQuery.data
        .filter((preference) => preference.channel === 'PUSH' && preference.petUuid === petUuid)
        .map((preference) => [preference.type, preference.enabled])
    );
    setValues(
      Object.fromEntries(
        PREFERENCE_DEFINITIONS.map((item) => [item.type, saved.get(item.type) ?? item.enabled])
      )
    );
  }, [petUuid, preferencesQuery.data]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      let pushReady = false;
      if (Object.values(values).some(Boolean)) {
        const tokenResult = await firebaseService.getFCMToken();
        pushReady = Boolean(tokenResult.token);
        if (tokenResult.token) await firebaseService.sendTokenToBackend(tokenResult.token);
      }

      const preferences: NotificationPreference[] = PREFERENCE_DEFINITIONS.map((item) => ({
        channel: 'PUSH',
        type: item.type,
        petUuid,
        enabled: values[item.type],
      }));
      const saved = await updateNotificationPreferences(preferences);
      return { saved, pushReady };
    },
    onSuccess: ({ saved, pushReady }) => {
      queryClient.setQueryData(notificationKeys.preferences(petUuid), saved);
      if (saved.length === 0 && PREFERENCE_DEFINITIONS.length > 0) {
        void preferencesQuery.refetch();
      }
      if (Object.values(values).some(Boolean) && !pushReady) {
        toast.success('Preferences saved', {
          description: 'Push permission is still off; enable it in your browser to receive alerts.',
        });
      } else {
        toast.success('Notification preferences saved');
      }
    },
    onError: (error) => {
      console.error('Failed to save notification preferences', error);
      toast.error('Notification preferences were not saved');
    },
  });

  const enabledCount = useMemo(
    () => Object.values(values).filter(Boolean).length,
    [values]
  );

  if (preferencesQuery.isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading notification preferences…
        </CardContent>
      </Card>
    );
  }

  if (preferencesQuery.isError) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
          <AlertCircle className="h-7 w-7 text-destructive" />
          <div>
            <p className="text-sm font-medium">Notification preferences could not be loaded</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Your saved choices have not been changed.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => preferencesQuery.refetch()}>
            <RefreshCw className="mr-2 h-3.5 w-3.5" /> Try again
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-primary" />
              Push Notification Settings
            </CardTitle>
            <CardDescription>Choose which alerts you want for this pet.</CardDescription>
          </div>
          <Badge variant="secondary">{enabledCount} Active</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {SECTIONS.map((section) => (
          <div key={section.id} className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
              <div className="h-px flex-1 bg-border" />
              <span>{section.title}</span>
              <div className="h-px flex-1 bg-border" />
            </div>
            {PREFERENCE_DEFINITIONS.filter((preference) => preference.category === section.id).map(
              (preference) => (
                <div
                  key={preference.type}
                  className="flex items-center justify-between rounded-lg border bg-card p-4 transition-colors hover:bg-accent/50"
                >
                  <div className="flex flex-1 items-start gap-3">
                    <div className="mt-0.5 rounded-lg bg-primary/10 p-2 text-primary">
                      {preference.icon}
                    </div>
                    <div className="flex-1">
                      <Label
                        htmlFor={`notification-${preference.type}`}
                        className="cursor-pointer text-base font-medium"
                      >
                        {preference.title}
                      </Label>
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        {preference.description}
                      </p>
                    </div>
                  </div>
                  <Switch
                    id={`notification-${preference.type}`}
                    checked={values[preference.type]}
                    disabled={saveMutation.isPending}
                    onCheckedChange={(enabled) =>
                      setValues((current) => ({ ...current, [preference.type]: enabled }))
                    }
                  />
                </div>
              )
            )}
          </div>
        ))}

        <div className="border-t pt-4">
          <Button
            className="w-full"
            disabled={saveMutation.isPending}
            onClick={() => saveMutation.mutate()}
          >
            {saveMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Notification Preferences
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
