import React from 'react';
import { View, Linking } from 'react-native';
import { Text } from '../Txt';
import { Pressable } from '../Press';
import { FCard, Note, DIM } from './Parts';

// "What research says" for If I slip. Every line is a finding from the named source, written in plain words.
// Nothing here is the app's own estimate. Studies show links, not proof that one thing causes another, and the card says so.

export type Ev = { t: string; src: string; url: string };
const TEAL = '#8fe9e2';

export function Evidence({ items, intro, color = TEAL }: { items: Ev[]; intro?: string; color?: string }) {
  return (
    <FCard icon="info" color={color} title="What research says" head="From outside sources" headC={DIM}
      how={['Each line is a finding from the source named under it.', 'Tap the source to read it.', 'These are general findings about groups of people. They do not predict your own life.']}
      why={['The app adds no numbers of its own here.', 'Studies like these find links between things. They do not prove that one causes the other.']}>
      {intro ? <Text style={{ color: 'rgba(255,255,255,.72)', fontSize: 12, lineHeight: 18, marginTop: 10 }}>{intro}</Text> : null}
      {items.map((e, i) => (
        <View key={i} style={{ marginTop: 14 }}>
          <Text style={{ color: '#fff', fontSize: 13, lineHeight: 19 }}>{e.t}</Text>
          <Pressable onPress={() => { try { Linking.openURL(e.url).catch(() => {}); } catch (x) {} }} style={{ marginTop: 5, alignSelf: 'flex-start' }} accessibilityLabel={'Open source: ' + e.src}>
            <Text style={{ color, fontSize: 11.5, lineHeight: 16, fontWeight: '700' }}>{'Source: ' + e.src}</Text>
          </Pressable>
        </View>
      ))}
      <Note t="General findings, not advice. If money or stress feels heavy, talk to someone you trust or a professional." />
    </FCard>
  );
}

// ---- The findings, by area. Written once here so the wording stays the same everywhere. ----
export const MONEY_DEBT: Ev[] = [
  { t: 'A review of 40 studies found that financial stress goes together with more depression in adults.', src: 'Financial stress and depression in adults, a systematic review, PLoS One, 2022', url: 'https://pubmed.ncbi.nlm.nih.gov/35192652/' },
  { t: 'In a study of about 8,400 young adults, high debt compared with what they owned went together with more stress, more depression and worse general health.', src: 'The high price of debt, Social Science & Medicine, 2013', url: 'https://pubmed.ncbi.nlm.nih.gov/23849243/' },
  { t: 'Researchers describe a loop: debt can worsen mental health, and the costs of poor mental health can add to debt.', src: 'University of Georgia, Gaurav Sinha on financial stress', url: 'https://news.uga.edu/financial-stress' },
];
export const MONEY_DEBT_MY: Ev[] = [
  { t: 'Licensed moneylenders in Malaysia may not charge more than 18% a year on unsecured loans or 12% on secured ones. The ministry advises borrowing only from licensed lenders, because unlicensed lenders may charge very high interest and use harassment when payments are missed.', src: 'Ministry of Housing and Local Government, reported by The Star, 2025', url: 'https://www.thestar.com.my/news/nation/2025/06/28/avoid-loan-sharks-so-you-dont-get-039home-visits039-borrowers-told' },
  { t: 'AKPK, set up by Bank Negara Malaysia, gives free counselling and debt restructuring to individuals. Contact them early, before payments are missed.', src: 'Bank Negara Malaysia, AKPK', url: 'https://www.bnm.gov.my/-/agensi-kaunseling-dan-pengurusan-kredit-commences-operations' },
];
export const MONEY_SAVE_MY: Ev[] = [
  { t: 'EPF sets a basic savings guide of RM240,000 by age 55, which pays RM1,000 a month for 20 years (age 55 to 75).', src: 'EPF, reported by Malay Mail, 2025', url: 'https://www.malaymail.com/news/malaysia/2025/09/25/epf-says-more-malaysians-saving-for-longer-golden-years-with-voluntary-top-ups/191473' },
  { t: 'As of October 2024, 36.2% of active EPF members aged 18 to 55 had reached the basic savings for their age.', src: 'Finance Ministry, reported by The Vibes, 2024', url: 'https://www.thevibes.com/articles/news/104242/over-two-million-epf-members-achieve-basic-savings-says-finance-ministry' },
  { t: 'Khazanah Research Institute estimated that over 90% of EPF members under 30 would not reach RM240,000 by retirement age.', src: 'Khazanah Research Institute, reported by The Star, 2024', url: 'https://www.thestar.com.my/news/nation/2024/09/26/over-90-of-epf-members-under-30-do-not-save-enough-for-retirement-says-report' },
];
export const TASKS: Ev[] = [
  { t: 'Research links putting tasks off with higher stress, and the link also works the other way: stress leads to more putting off.', src: 'Sirois, Procrastination and stress, a conceptual review, 2023', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10049005' },
  { t: 'A review of studies on procrastination and negative emotions looked at depression, anxiety and stress. It reports that later studies suggest the link can run in both directions.', src: 'Frontiers in Psychiatry, 2025', url: 'https://www.frontiersin.org/articles/10.3389/fpsyt.2025.1624094/full' },
];
export const HEALTH: Ev[] = [
  { t: 'Sleep experts advise adults to sleep 7 or more hours a night. Sleeping less than 7 hours regularly goes together with weight gain, diabetes, high blood pressure, heart disease, stroke, depression and a higher risk of death.', src: 'American Academy of Sleep Medicine and Sleep Research Society, 2015', url: 'https://pubmed.ncbi.nlm.nih.gov/25979105/' },
  { t: 'Across 15 studies, people who walked more had a lower risk of dying. The drop continued until about 6,000 to 8,000 steps a day for people aged 60 and over, and 8,000 to 10,000 for younger adults.', src: 'Paluch et al., Lancet Public Health, 2022', url: 'https://pubmed.ncbi.nlm.nih.gov/35247352/' },
];
export const DOCS: Ev[] = [
  { t: 'For most countries, visitors must have a passport that is valid for six months after they plan to arrive. The period can vary by country.', src: 'IATA Knowledge Hub', url: 'https://www.iata.org/en/publications/newsletters/iata-knowledge-hub/the-most-important-travel-documents-for-your-trip/' },
  { t: 'The US State Department generally advises having at least six months left on a passport. Some airlines may not let you board if you do not meet a country\'s rule.', src: 'US Department of State, as reported by KHOU Verify', url: 'https://khou.com/article/news/verify/travel-verify/passport-at-least-six-months-before-expiration-to-travel-to-some-countries/536-af6a34c7-5a0f-49e1-93e0-95ac2f060ee7' },
];
