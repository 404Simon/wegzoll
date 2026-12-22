import { useText } from "~/i18n/index.ts";
import { Dialog } from "./ui/dialog.tsx";

export const RulesDialog = ({
  isOpen,
  onClose,
}: {
  readonly isOpen: boolean;
  readonly onClose: () => void;
}) => {
  const text = useText();
  return (
    <Dialog title={text.rules.title} isOpen={isOpen} onClose={onClose}>
      <div className="grid gap-4 pb-2">
        {text.rules.sections.map((section) => (
          <section key={section.title}>
            <h3 className="font-extrabold">{section.title}</h3>
            <p className="leading-snug text-gravel">{section.text}</p>
          </section>
        ))}
        <section>
          <h3 className="pb-1 font-extrabold">{text.tricks.title}</h3>
          <dl className="grid gap-1.5 leading-snug">
            {Object.values(text.tricks.items).map((trick) => (
              <div key={trick.name}>
                <dt className="inline font-bold">{trick.name}: </dt>
                <dd className="inline text-gravel">{trick.text}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </Dialog>
  );
};
