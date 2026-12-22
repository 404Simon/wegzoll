import { createRootRoute, Outlet } from "@tanstack/react-router";
import { NoticeBar } from "~/components/notice-bar.tsx";

const Root = () => (
  <>
    <Outlet />
    <NoticeBar />
  </>
);

export const Route = createRootRoute({ component: Root });
