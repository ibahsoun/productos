import { createBrowserRouter, Outlet, RouterProvider } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { PagePlaceholder } from '@/components/layout/PagePlaceholder';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { ProjectsPage } from '@/features/projects/ProjectsPage';
import { ProjectDetailPage } from '@/features/projects/ProjectDetailPage';
import { TasksPage } from '@/features/tasks/TasksPage';
import { RoadmapsPage } from '@/features/roadmaps/RoadmapsPage';
import { SharedSpacePage } from '@/features/shared-space/SharedSpacePage';
import { AssistantPage } from '@/features/assistant/AssistantPage';
import { StyleguidePage } from '@/pages/StyleguidePage';
import { FeedbackPage } from '@/pages/public/FeedbackPage';
import { InvitePage } from '@/pages/public/InvitePage';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { AuthLayout } from '@/features/auth/AuthLayout';
import { RequireAuth } from '@/features/auth/RequireAuth';
import { SignInPage } from '@/features/auth/SignInPage';
import { SignUpPage } from '@/features/auth/SignUpPage';

/** AuthProvider wraps everything so both the guard and the auth pages share session state. */
function RootLayout() {
  return (
    <AuthProvider>
      <Outlet />
    </AuthProvider>
  );
}

// Remaining placeholder pages (heading only); the rest are real feature modules.
const APP_PAGES: { path: string; title: string; description?: string }[] = [
  { path: 'bugs', title: 'Bugs' },
  { path: 'documents', title: 'Documents' },
  { path: 'knowledge-base', title: 'Knowledge Base' },
  { path: 'customers', title: 'Customers' },
  { path: 'finance', title: 'Finance' },
  { path: 'team', title: 'Team' },
  { path: 'notifications', title: 'Notifications' },
  { path: 'settings', title: 'Settings' },
];

const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      // Public auth pages — rendered outside AppLayout (no sidebar/topbar).
      {
        element: <AuthLayout />,
        children: [
          { path: 'sign-in', element: <SignInPage /> },
          { path: 'sign-up', element: <SignUpPage /> },
        ],
      },

      // Styleguide stays publicly reachable.
      { path: 'styleguide', element: <StyleguidePage /> },

      // Public (no auth): beta-tester feedback forms + collaborator invites.
      { path: 'feedback/:token', element: <FeedbackPage /> },
      { path: 'invite/:token', element: <InvitePage /> },

      // Everything below requires authentication.
      {
        element: <RequireAuth />,
        children: [
          {
            element: <AppLayout />,
            children: [
              { index: true, element: <DashboardPage /> },
              { path: 'projects', element: <ProjectsPage /> },
              { path: 'projects/:id', element: <ProjectDetailPage /> },
              { path: 'tasks', element: <TasksPage /> },
              { path: 'roadmaps', element: <RoadmapsPage /> },
              { path: 'shared', element: <SharedSpacePage /> },
              { path: 'assistant', element: <AssistantPage /> },
              ...APP_PAGES.map(({ path, title, description }) => ({
                path,
                element: <PagePlaceholder title={title} description={description} />,
              })),
            ],
          },
        ],
      },
    ],
  },
]);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
