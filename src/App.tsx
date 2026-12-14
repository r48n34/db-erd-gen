import '@mantine/core/styles.css';

import '@xyflow/react/dist/style.css';

import './styles/global.css';

import { MantineProvider } from '@mantine/core';

import { ErrorBoundary } from "react-error-boundary";
import { Analytics } from '@vercel/analytics/react';

import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { lazy, Suspense } from 'react';

import ErrorComp from './components/common/ErrorComp';
import LoadingPage from './components/common/LoadingPage';
import theme from './theme';

const MainPage = lazy(() => import('./pages/MainPage'));
const HomePage = lazy(() => import('./pages/HomePage'));

const router = createBrowserRouter([
    {
        path: "/",
        element: <MainPage />,
    },
    {
        path: "/home",
        element: <HomePage />,
    },
]);

function App() {

    return (
        <>
            <Analytics />
            <MantineProvider theme={theme} defaultColorScheme="dark">
                <ErrorBoundary fallback={<ErrorComp />}>
                    <Suspense fallback={<LoadingPage />}>
                        <RouterProvider router={router} />
                    </Suspense>
                </ErrorBoundary>
            </MantineProvider>
        </>
    )
}

export default App
