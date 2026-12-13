import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { formatDistanceToNow, parseISO } from 'date-fns';
import {
  Bell,
  CalendarClock,
  CheckCheck,
  Loader2,
  Mail,
  PawPrint,
  RefreshCw,
  Stethoscope,
  UserPlus,
} from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { hasAuthToken } from '@/utils/authStorage';
import { cn } from '@/lib/utils';
import {
  AppNotification,
  fetchNotifications,
  fetchUnreadNotificationCount,
  markAllNotificationsRead,
  markNotificationRead,
  NotificationPage,
  NOTIFICATION_REFRESH_EVENT,
  notificationKeys,
} from '@/services/notificationService';
import { toast } from 'sonner';
import { resolveNotificationUrl } from '@/utils/notificationNavigation';

function notificationIcon(type: string) {
  const normalized = type.toUpperCase();
  if (normalized.includes('INVITE')) return UserPlus;
  if (normalized.includes('VISIT') || normalized.includes('APPOINT')) return CalendarClock;
  if (
    normalized.includes('VACCIN') ||
    normalized.includes('MEDICATION') ||
    normalized.includes('HEALTH')
  ) {
    return Stethoscope;
  }
  if (normalized.includes('PET') || normalized.includes('PATIENT')) return PawPrint;
  return Mail;
}

function safeDisplayTime(value: string) {
  try {
    return formatDistanceToNow(parseISO(value), { addSuffix: true });
  } catch {
    return '';
  }
}

export function PortalNotifications({ basePath }: { basePath: string }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const authenticated = hasAuthToken();

  const countQuery = useQuery({
    queryKey: notificationKeys.unreadCount(),
    queryFn: fetchUnreadNotificationCount,
    enabled: authenticated,
    refetchOnWindowFocus: true,
    refetchInterval: 60_000,
    staleTime: 15_000,
    retry: 1,
  });

  const notificationsQuery = useQuery({
    queryKey: notificationKeys.list(0, 30),
    queryFn: () => fetchNotifications({ page: 0, size: 30 }),
    enabled: authenticated && open,
    refetchOnWindowFocus: true,
    refetchInterval: open ? 60_000 : false,
    staleTime: 10_000,
    retry: 1,
  });

  useEffect(() => {
    if (!authenticated) {
      queryClient.removeQueries({ queryKey: notificationKeys.all });
      return;
    }

    const onRefresh = () => {
      void queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    };
    window.addEventListener(NOTIFICATION_REFRESH_EVENT, onRefresh);
    return () => window.removeEventListener(NOTIFICATION_REFRESH_EVENT, onRefresh);
  }, [authenticated, queryClient]);

  const markReadMutation = useMutation({
    mutationFn: markNotificationRead,
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: notificationKeys.list(0, 30) });
      const previous = queryClient.getQueryData<NotificationPage>(notificationKeys.list(0, 30));
      queryClient.setQueryData<NotificationPage>(notificationKeys.list(0, 30), (page) => {
        if (!page) return page;
        return {
          ...page,
          content: page.content.map((item: AppNotification) =>
            String(item.id) === String(id)
              ? { ...item, readAt: item.readAt ?? new Date().toISOString() }
              : item
          ),
        };
      });
      queryClient.setQueryData(
        notificationKeys.unreadCount(),
        (count: number | undefined) => Math.max(0, (count ?? 1) - 1)
      );
      return { previous };
    },
    onError: (error, _id, context) => {
      if (context?.previous) {
        queryClient.setQueryData(notificationKeys.list(0, 30), context.previous);
      }
      toast.error('Could not mark notification as read');
      console.error('Failed to mark notification read', error);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    },
  });

  const readAllMutation = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () => {
      queryClient.setQueryData(notificationKeys.unreadCount(), 0);
      queryClient.setQueryData<NotificationPage>(notificationKeys.list(0, 30), (page) =>
        page
          ? {
              ...page,
              content: page.content.map((item: AppNotification) => ({
                ...item,
                readAt: item.readAt ?? new Date().toISOString(),
              })),
            }
          : page
      );
      void queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    },
    onError: () => toast.error('Could not mark all notifications as read'),
  });

  const items = notificationsQuery.data?.content ?? [];
  const unreadCount = countQuery.data ?? 0;
  const hasUnread = unreadCount > 0 || items.some((item) => !item.readAt);
  const subtitle = useMemo(
    () => (hasUnread ? `${unreadCount || 'Some'} unread` : 'You are all caught up'),
    [hasUnread, unreadCount]
  );

  const openNotification = async (item: AppNotification) => {
    if (!item.readAt) {
      try {
        await markReadMutation.mutateAsync(item.id);
      } catch {
        return;
      }
    }
    setOpen(false);
    navigate(resolveNotificationUrl(item.url, {
      origin: window.location.origin,
      basePath,
      type: item.type,
    }));
  };

  return (
    <Popover modal={false} open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative shrink-0" aria-label="Notifications">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-destructive-foreground">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        collisionPadding={12}
        className="z-[200] w-[min(400px,calc(100vw-1.5rem))] overflow-hidden p-0"
      >
        <div className="flex items-center justify-between gap-3 border-b border-border bg-muted/30 px-4 py-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold">Notifications</p>
            <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 text-xs"
            disabled={!hasUnread || readAllMutation.isPending}
            onClick={() => readAllMutation.mutate()}
          >
            {readAllMutation.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <CheckCheck className="mr-1.5 h-3.5 w-3.5" />
            )}
            Read all
          </Button>
        </div>

        <div className="max-h-[380px] overflow-y-auto">
          {notificationsQuery.isLoading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading notifications…
            </div>
          ) : notificationsQuery.isError ? (
            <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
              <p className="text-sm text-muted-foreground">Notifications could not be loaded.</p>
              <Button size="sm" variant="outline" onClick={() => notificationsQuery.refetch()}>
                <RefreshCw className="mr-2 h-3.5 w-3.5" /> Try again
              </Button>
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-10 text-center">
              <Bell className="mb-3 h-8 w-8 text-muted-foreground/60" />
              <p className="text-sm font-medium">No notifications yet</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Clinic invites, visit updates, and account alerts will appear here.
              </p>
            </div>
          ) : (
            items.map((item) => {
              const Icon = notificationIcon(item.type);
              const unread = !item.readAt;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={cn(
                    'flex w-full gap-3 border-b border-border/60 px-4 py-3 text-left transition-colors last:border-0 hover:bg-muted/50',
                    unread && 'bg-primary/[0.04]'
                  )}
                  disabled={
                    markReadMutation.isPending &&
                    String(markReadMutation.variables) === String(item.id)
                  }
                  onClick={() => void openNotification(item)}
                >
                  <div
                    className={cn(
                      'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
                      unread ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground'
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start gap-2">
                      <p className={cn('min-w-0 flex-1 truncate text-sm', unread ? 'font-semibold' : 'font-medium')}>
                        {item.title}
                      </p>
                      {unread && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />}
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{item.body}</p>
                    {safeDisplayTime(item.sentAt) && (
                      <p className="mt-1.5 text-[10px] text-muted-foreground">
                        {safeDisplayTime(item.sentAt)}
                      </p>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
