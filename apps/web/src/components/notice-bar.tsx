import { useText } from "~/i18n/index.ts";
import { useNotice } from "~/lib/notice.ts";

export const NoticeBar = () => {
  const notice = useNotice((state) => state.notice);
  const text = useText();
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-[max(1rem,env(safe-area-inset-top))] z-60 flex justify-center px-4"
    >
      {notice && (
        <p
          key={notice.id}
          className="animate-rise rounded-xl bg-halt px-5 pt-3 pb-2 font-bold text-white shadow-xl"
        >
          {text.errors[notice.problem]}
        </p>
      )}
    </div>
  );
};
