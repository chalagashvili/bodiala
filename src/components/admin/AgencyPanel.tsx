import { useState, type SyntheticEvent, type Dispatch, type SetStateAction } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Photo } from "@/components/ui/Photo";
import type { AgencySettings, DailyPhoto } from "@/types/tour";
import { api } from "./studio";
import { ConfirmDelete, Empty, StudioDialog, type Notify } from "./StudioUI";

interface Props {
  tab: "photos" | "settings";
  photos: DailyPhoto[];
  setPhotos: Dispatch<SetStateAction<DailyPhoto[]>>;
  settings: AgencySettings;
  onSave: (updated: AgencySettings) => void;
  notify: Notify;
}
export function AgencyPanel({ tab, photos, setPhotos, settings, onSave, notify }: Props) {
  const [adding, setAdding] = useState(false);
  const [remove, setRemove] = useState<DailyPhoto | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [upload, setUpload] = useState(false);
  async function submit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    const data = new FormData(e.currentTarget);
    const fields = Object.fromEntries(data);
    try {
      if (tab === "settings") {
        const result = await api<{ settings: AgencySettings }>("settings", "PUT", {
          ...fields,
          defaultMarkupGel: Number(fields.defaultMarkupGel),
          usdRate: Number(fields.usdRate),
          eurRate: Number(fields.eurRate),
        });
        onSave(result.settings);
        notify("პარამეტრები შენახულია");
      } else {
        if (upload) {
          const media = new FormData();
          media.append("file", data.get("file")!);
          const res = await fetch("/api/admin/upload", { method: "POST", body: media });
          if (!res.ok) throw Error("ფოტო ვერ აიტვირთა. შეამოწმე ფორმატი და ზომა.");
          fields.imageUrl = (await res.json()).url;
          delete fields.file;
        }
        const result = await api<{ photo: DailyPhoto }>("daily-photos", "POST", fields);
        setPhotos((prev) => [result.photo, ...prev]);
        setAdding(false);
        notify("ფოტო დაემატა");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "შენახვა ვერ მოხერხდა.");
    } finally {
      setSaving(false);
    }
  }
  if (tab === "settings")
    return (
      <>
        <div className="st-title">
          <h1>პარამეტრები</h1>
        </div>
        <form onSubmit={submit} className="st-settings">
          <fieldset disabled={saving}>
            <h2>სააგენტოს ინფორმაცია</h2>
            <label>
              WhatsApp-ის ნომერი
              <input
                name="whatsappPhone"
                type="tel"
                required
                maxLength={24}
                pattern="[+]?[0-9 ]{7,24}"
                defaultValue={settings.whatsappPhone}
              />
            </label>
            <div className="st-fields">
              <label>
                ოფისის მისამართი
                <input
                  required
                  name="officeAddressKa"
                  maxLength={180}
                  defaultValue={settings.officeAddressKa}
                />
              </label>
              <label>
                მისამართი ინგლისურად
                <input
                  required
                  name="officeAddressEn"
                  maxLength={180}
                  defaultValue={settings.officeAddressEn}
                />
              </label>
              <label>
                სლოგანი
                <input name="sloganKa" required maxLength={90} defaultValue={settings.sloganKa} />
              </label>
              <label>
                სლოგანი ინგლისურად
                <input name="sloganEn" required maxLength={90} defaultValue={settings.sloganEn} />
              </label>
            </div>
            <h2>ფასები და ვალუტა</h2>
            <div className="st-fields">
              <label>
                სტანდარტული ფასნამატი (₾)
                <input
                  name="defaultMarkupGel"
                  required
                  type="number"
                  min="50"
                  max="1500"
                  defaultValue={settings.defaultMarkupGel}
                />
              </label>
              <label>
                1 ევრო (₾)
                <input
                  name="eurRate"
                  required
                  type="number"
                  step="0.0001"
                  min="0.0001"
                  defaultValue={settings.eurRate}
                />
              </label>
              <label>
                1 დოლარი (₾)
                <input
                  name="usdRate"
                  required
                  type="number"
                  step="0.0001"
                  min="0.0001"
                  defaultValue={settings.usdRate}
                />
              </label>
            </div>
            {error && <p role="alert">{error}</p>}
            <div className="sd-actions">
              <button className="st-btn primary">{saving ? "ინახება…" : "ცვლილებების შენახვა"}</button>
            </div>
          </fieldset>
        </form>
      </>
    );
  return (
    <>
      <div className="st-title">
        <h1>დღის ფოტოები</h1>
        <button
          className="st-btn primary"
          onClick={() => {
            setError("");
            setAdding(true);
          }}
        >
          <Plus size={17} />
          ფოტოს დამატება
        </button>
      </div>
      <div className="st-gallery">
        {photos.map((p) => (
          <article key={p.id}>
            <Photo
              src={p.imageUrl}
              sizes="(max-width:600px) 92vw, (max-width:1000px) 45vw, 360px"
              alt={p.titleKa}
            />
            <div>
              <div>
                <h3>{p.titleKa}</h3>
                <p>{p.locationKa || p.locationEn}</p>
              </div>
              <button
                className="st-icon st-red"
                aria-label={"წაშლა · " + p.titleKa}
                onClick={() => setRemove(p)}
              >
                <Trash2 size={17} />
              </button>
            </div>
          </article>
        ))}
      </div>
      {!photos.length && (
        <Empty title="ფოტოები ჯერ არ არის" description="დაამატე ფოტო მთავარ გვერდზე გამოსაჩენად." />
      )}
      {adding && (
        <StudioDialog
          title="ახალი ფოტო"
          onClose={() => {
            if (!saving) setAdding(false);
          }}
        >
          <form onSubmit={submit} className="st-photo-form">
            <div className="st-actions">
              <button
                type="button"
                className="st-btn"
                aria-pressed={!upload}
                onClick={() => setUpload(false)}
              >
                ბმული
              </button>
              <button type="button" className="st-btn" aria-pressed={upload} onClick={() => setUpload(true)}>
                ატვირთვა
              </button>
            </div>
            {upload ? (
              <label>
                ფოტო · მაქს. 8 მბ
                <input type="file" name="file" required accept="image/jpeg,image/webp,image/png,image/avif" />
              </label>
            ) : (
              <label>
                ფოტოს ბმული
                <input name="imageUrl" required placeholder="https://…" pattern="(?:https?://|/).*" />
              </label>
            )}
            <div className="st-fields">
              <label>
                სათაური
                <input name="titleKa" required maxLength={120} />
              </label>
              <label>
                სათაური ინგლისურად
                <input name="titleEn" required maxLength={120} />
              </label>
              <label>
                მდებარეობა
                <input name="locationKa" required />
              </label>
              <label>
                მდებარეობა ინგლისურად
                <input name="locationEn" required />
              </label>
            </div>
            <label>
              ქვეყანა ინგლისურად
              <input name="linkedCountry" required />
            </label>
            <label>
              აღწერა
              <textarea name="captionKa" rows={2} maxLength={400} />
            </label>
            <label>
              აღწერა ინგლისურად
              <textarea name="captionEn" rows={2} maxLength={400} />
            </label>
            {error && <p role="alert">{error}</p>}
            <button className="st-btn primary" disabled={saving}>
              {saving ? "ინახება…" : "ფოტოს დამატება"}
            </button>
          </form>
        </StudioDialog>
      )}
      {remove && (
        <ConfirmDelete
          name={remove.titleKa}
          close={() => setRemove(null)}
          remove={async () => {
            await api("daily-photos/" + encodeURIComponent(remove.id), "DELETE");
            setPhotos((prev) => prev.filter((p) => p.id !== remove.id));
            notify("ფოტო წაიშალა");
          }}
        />
      )}
    </>
  );
}
