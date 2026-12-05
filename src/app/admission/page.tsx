import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/sections/PageHero";
import { SectionHeader } from "@/components/sections/Intro";
import { Reveal, Stagger } from "@/components/motion/Reveal";
import { Icon, type IconName } from "@/components/ui/Icon";
import { CtaBanner } from "@/components/sections/CtaBanner";
import { site } from "@/data/site";

export const metadata: Metadata = {
  title: "Qabul",
  description:
    "202-maktabga qabul: qanday boshlash, hujjatlar bo‘yicha savollar va ma’muriyat bilan bog‘lanish yo‘li.",
};

/**
 * Qabul sahifasi — ataylab faqat jarayon tuzilmasi.
 * Muddatlar, hujjatlar ro'yxati, yosh va sinf talablari maktab ma'muriyati tomonidan
 * tasdiqlangach shu yerga kiritiladi (docs/ yoki admin panel orqali). To'qilgan
 * ma'lumot YO'Q.
 */
const STEPS: Array<{ icon: IconName; title: string; text: string }> = [
  {
    icon: "phone",
    title: "Ma’muriyat bilan bog‘laning",
    text: "Telefon orqali yoki saytdagi forma orqali yozing: qaysi sinfga qabul qilmoqchi ekaningizni ayting.",
  },
  {
    icon: "clipboard",
    title: "Talablarni aniqlashtiring",
    text: "Qabul muddati, kerakli hujjatlar va sinfdagi bo‘sh o‘rinlar haqida joriy ma’lumotni ma’muriyatdan oling.",
  },
  {
    icon: "file",
    title: "Hujjatlarni tayyorlang",
    text: "Ma’muriyat aytgan ro‘yxat bo‘yicha hujjatlarni to‘plang va topshirish vaqtini kelishing.",
  },
  {
    icon: "graduation",
    title: "Qaror va o‘qishni boshlash",
    text: "Ariza ko‘rib chiqilgach, ma’muriyat sizga natijani xabar qiladi va keyingi qadamlarni tushuntiradi.",
  },
];

export default function AdmissionPage() {
  return (
    <>
      <PageHero
        eyebrow="Qabul"
        title={<>Farzandingizni 202-maktabga qanday yozdirish mumkin</>}
        description="Qabul bo‘yicha birinchi qadam — ma’muriyat bilan aloqa. Quyida jarayonning umumiy tartibi keltirilgan."
        crumbs={[{ label: "Qabul" }]}
        image="/images/edu-classroom.jpg"
      />

      <section data-ambient="/images/edu-classroom.jpg" className="section-pad" aria-label="Qabul qadamlari">
        <div className="container-x">
          <SectionHeader
            index="01"
            eyebrow="Qadamlar"
            title={
              <>
                To‘rt oddiy <em className="em-accent">qadam</em>
              </>
            }
            description="Aniq muddat va hujjatlar ro‘yxati o‘quv yiliga qarab o‘zgarishi mumkin, shuning uchun ularni ma’muriyatdan so‘rang."
          />
          <Stagger className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <Reveal key={s.title}>
                <article className="tile n n-card h-full">
                  <div className="flex items-center justify-between">
                    <span className="tile-idx">0{i + 1}</span>
                    <span className="tile-ico">
                      <Icon name={s.icon} size={21} />
                    </span>
                  </div>
                  <h3 className="h3 mt-5">{s.title}</h3>
                  <p className="mt-3 text-[0.93rem] leading-relaxed text-muted">{s.text}</p>
                </article>
              </Reveal>
            ))}
          </Stagger>
        </div>
      </section>

      <section className="band section-pad-tight" aria-label="Aloqa va ariza">
        <div className="container-x grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <Reveal>
            <div className="n p-7 sm:p-9">
              <p className="eyebrow">Ariza qoldiring</p>
              <h2 className="h3 mt-4">Qabul bo‘yicha savolingiz bormi?</h2>
              <p className="mt-3 max-w-[52ch] text-[0.95rem] leading-relaxed text-muted">
                Formani to‘ldiring — mavzu “Qabul haqida” deb avtomatik tanlangan bo‘ladi. Ma’muriyat siz
                ko‘rsatgan raqam yoki pochta orqali javob beradi.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href="/contact#form" className="btn btn-accent btn-lg">
                  Qabulga ariza yuborish
                  <Icon name="arrow-up-right" size={17} className="btn-ar-diag" />
                </Link>
                <Link href="/contact#faq" className="btn btn-ghost btn-lg">
                  Savol-javoblar
                </Link>
              </div>
            </div>
          </Reveal>

          <Reveal delay={90}>
            <div className="n h-full p-7 sm:p-9">
              <p className="eyebrow">To‘g‘ridan-to‘g‘ri</p>
              <ul className="mt-5 grid gap-4 text-[0.95rem]">
                <li className="flex items-start gap-3">
                  <Icon name="phone" size={18} className="mt-0.5 flex-none text-[color:var(--accent-ink)]" />
                  <a href={site.phone.href} className="font-bold">{site.phone.display}</a>
                </li>
                <li className="flex items-start gap-3">
                  <Icon name="clock" size={18} className="mt-0.5 flex-none text-[color:var(--accent-ink)]" />
                  <span className="font-semibold">
                    {site.hours[0].days}: {site.hours[0].time}
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <Icon name="pin" size={18} className="mt-0.5 flex-none text-[color:var(--accent-ink)]" />
                  <span className="font-semibold">{site.address}</span>
                </li>
              </ul>
              <p className="mt-6 flex items-start gap-2.5 rounded-[14px] bg-[color:var(--accent-soft)] p-4 text-[0.84rem] font-semibold leading-snug text-[color:var(--accent-ink)]">
                <Icon name="alert" size={17} className="mt-0.5 flex-none" />
                Telefon va manzil hozircha namunaviy — rasmiy ma’lumot kiritilgach yangilanadi.
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      <CtaBanner
        title="Ochiq eshiklar kuniga yozilmoqchimisiz?"
        text="Maktab bilan joyida tanishish uchun bizga yozing — qulay vaqtni birga kelishamiz."
      />
    </>
  );
}
