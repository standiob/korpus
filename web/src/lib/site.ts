/** Stałe treści serwisu przeniesione 1:1 ze strony korpus.com.pl (menu, stopka, dane stowarzyszenia). */

export const ORG = {
  name: "Stowarzyszenie Złotowski Korpus Ekspedycyjny",
  shortName: "Złotowski Korpus Ekspedycyjny",
  street: "ul. Plażowa 2",
  postal: "77-400 Złotów",
  nip: "7671698557",
  krs: "0000393689",
  regon: "301899654",
  bank: "SBL Zakrzewo 81 8944 0003 0003 4962 2000 0010",
  about:
    "Złotowski Korpus Ekspedycyjny to stowarzyszenie zajmujące się lokalną turystyką poprzez organizację wycieczek, rajdów i gier terenowych. Organizację tworzą pasjonaci różnych aktywności fizycznych, którzy od 2010 roku rozwijają swoje zainteresowania, dzieląc się nimi z tymi którzy uczestniczą w organizowanych przez stowarzyszenie wydarzeniach. ZKE działa również na rzecz rozwoju wolontariatu lokalnego.",
  facebook: "https://www.facebook.com/people/Z%C5%82otowski-Korpus-Ekspedycyjny/100068127226383/",
  youtube: "https://www.youtube.com/@zotowskikorpusekspedycyjny2382/featured",
};

export interface MenuItem {
  label: string;
  href: string;
  children?: MenuItem[];
}

/** Menu główne — kolejność i etykiety jak na korpus.com.pl. */
export const MENU: MenuItem[] = [
  { label: "Zapisy", href: "/zapisy" },
  { label: "Blog", href: "/blog" },
  { label: "OrganizaTOR (wolontariat)", href: "/organizator" },
  { label: "Orienteering (ZPK)", href: "/zielony-punkt-kontrolny-zlotow" },
  {
    label: "Stowarzyszenie",
    href: "/",
    children: [
      { label: "Dane i darowizny", href: "/darowizny" },
      { label: "Historia ZKE", href: "/o-nas" },
      { label: "Zespół", href: "/zespol" },
      { label: "Polityka plików cookies (EU)", href: "/polityka-plikow-cookies-eu" },
    ],
  },
  { label: "Wiata", href: "/wiata" },
];
