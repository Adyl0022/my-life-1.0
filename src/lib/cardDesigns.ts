// Card designs for the Documents wallet. Every card category has its own set of looks (24 each), so a bank card only shows bank looks,
// a member card only member looks, and so on. They are original designs made for My Life 1.0 that follow what real cards of that kind look like
// (bank cards: tier colours and finishes such as gold, platinum, black metal; member cards: shop and loyalty colours; ID cards: security-print colours).
// No real bank, network or brand logo or artwork is copied.
export type Design = { k: string; n: string; g: [string, string, string]; ink: string; soft: string; pat: string };
type Row = string; // 'Name|c1|c2|c3|pattern|d or l'
const D = (deck: string, rows: Row[]): Design[] => rows.map((r) => {
  const [n, a, b, c, pat, tone] = r.split('|');
  const dark = tone !== 'l';
  return { k: deck + '.' + n.toLowerCase().replace(/[^a-z0-9]+/g, '-'), n, g: [a, b, c] as [string, string, string], ink: dark ? '#ffffff' : '#1c2030', soft: dark ? 'rgba(255,255,255,.72)' : 'rgba(28,32,48,.62)', pat };
});

export const DECKS: Record<string, Design[]> = {
  // Bank cards: debit and credit, from first card to metal card
  financial: D('financial', [
    'Classic Blue|#0b1d5c|#1a3b9e|#3f6fe0|guilloche|d', 'Classic Navy|#071033|#12236b|#2c48b8|waves|d', 'Gold|#8a6414|#d4a63c|#f6e3a1|lattice|l', 'Rose Gold|#9c5a4a|#e0a392|#fbe0d3|sunburst|l',
    'Platinum|#7c8491|#c3c9d2|#f1f3f6|brushed|l', 'Titanium|#2b2f36|#5b6270|#9aa3b2|hex|d', 'Black Metal|#050506|#17181c|#34363d|brushed|d', 'Obsidian|#08070d|#1d1530|#3b2a63|topo|d',
    'Signature Green|#04301f|#0b6b45|#2fc08a|guilloche|d', 'Emerald Business|#052b2b|#0a5c58|#1fa89b|grid|d', 'Infinite Violet|#1a0b3d|#4a2aa8|#9a7bff|mesh|d', 'Royal Purple|#2a0a3d|#6a1fa0|#c06bff|arcs|d',
    'Crimson|#4a0a14|#a3162b|#f0566a|rays|d', 'Ruby Travel|#3d0a22|#a8174f|#ff6fa3|sunburst|d', 'Sunset Cashback|#5a1330|#c2412d|#ffb35c|rays|d', 'Amber Fuel|#4a2200|#c26a10|#ffc65c|chevron|d',
    'Ocean Travel|#052f4f|#0f6aa6|#4cc3ff|waves|d', 'Sky Student|#0c4a8a|#2f8fe0|#9fdcff|dots|d', 'Teal Everyday|#06323a|#0f7a86|#5fe0d8|scales|d', 'Mint Digital|#0a3b33|#25a98a|#b4f5df|circuit|d',
    'Graphite|#101114|#2a2d34|#555b68|weave|d', 'Pearl White|#c9ced6|#eceff3|#ffffff|topo|l', 'Sand Premier|#a58a5c|#d9c39a|#f5ead2|stripes|l', 'Midnight Glass|#0b1230|#1a2a73|#3f55d9|bubbles|d',
  ]),
  // Member and loyalty cards: shops, fuel, coffee, cinema, pharmacy, gym
  members: D('members', [
    'Fresh Mart|#0c5a2a|#22a04a|#9be37a|dots|d', 'Hyper Red|#8a0f1b|#d92b3a|#ff8a8f|stripes|d', 'Department Store|#1a1a1a|#3a3a3f|#8a8a92|lattice|d', 'Beauty Pink|#8a1f55|#d9528f|#ffc2dc|bubbles|d',
    'Fuel Rewards|#8a1a0a|#e2561c|#ffc34d|chevron|d', 'Coffee Brown|#2b1608|#6b3d1a|#c28a55|topo|d', 'Cinema Night|#0b0b2e|#2a1f7a|#7a5cff|rays|d', 'Pharmacy Care|#064a3f|#13a08a|#b7f2e6|cross|d',
    'Fashion Black|#0a0a0c|#1c1c22|#45454f|weave|d', 'Fashion Cream|#d9cdb5|#efe7d6|#fffaf0|lines|l', 'Sports Orange|#a8350a|#f06a1d|#ffc08a|sunburst|d', 'Gym Steel|#1b232e|#3a4756|#8b9bb0|hex|d',
    'Book Blue|#0c2f6b|#1f5fc4|#8fc0ff|grid|d', 'Kids Rainbow|#5a1fa0|#e0457b|#ffc64d|bubbles|d', 'Pet Care|#0d5a5a|#2fb0a0|#ffd98a|dots|d', 'Home Living|#4a3a2a|#9a7a58|#e8d4b0|scales|d',
    'Electronics|#06203f|#0f5aa8|#38c0ff|circuit|d', 'Travel Club|#06324f|#0e86a8|#7ae0f0|waves|d', 'Airline Silver|#4a5260|#9aa4b4|#e6ebf2|brushed|l', 'Hotel Gold|#5a4210|#b8902e|#f0d58a|guilloche|d',
    'Premium Plus|#150f2e|#2f2466|#6f5bd1|mesh|d', 'Green Points|#054a2c|#10905a|#6fe6b0|arcs|d', 'Warm Gold|#9a6a14|#e0b040|#fbe7a8|lattice|l', 'Ice Blue|#a9c8e6|#d4e6f6|#f4faff|topo|l',
  ]),
  // Identity cards
  idcard: D('idcard', [
    'Security Blue|#0b2a6b|#1e57c0|#6fa8ff|guilloche|d', 'Citizen Navy|#06153d|#10307f|#2f5fd0|lines|d', 'Heritage Maroon|#4a0f1c|#8e1d34|#d65c78|lattice|d', 'National Green|#073a22|#12804a|#6fe0a0|rings|d',
    'Republic Red|#5a0a12|#b3162a|#ff6b78|rays|d', 'Desert Sand|#8a6a3a|#d2b27a|#f4e4bf|stripes|l', 'Teal Registry|#073b44|#10808f|#6fe0ea|waves|d', 'Violet Secure|#220b4a|#4f2aa0|#a98bff|mesh|d',
    'Slate Grey|#252a33|#4b5463|#98a3b6|hex|d', 'Silver Document|#8a919d|#c7ccd4|#f2f4f7|brushed|l', 'Ivory Paper|#cfc6b0|#ebe4d2|#fbf7ec|topo|l', 'Cobalt Chip|#082a5a|#0f5fb8|#3fb0ff|circuit|d',
    'Pine|#0a3a30|#177a63|#7ee0c0|scales|d', 'Orchid|#4a1a55|#9a3fb0|#e7a8f5|bubbles|d', 'Copper|#5a2a12|#b0602a|#f0b07a|chevron|d', 'Ink Black|#08090c|#1a1d25|#3a4050|weave|d',
    'Sky Light|#2a6fb0|#7ab8ee|#e2f3ff|dots|d', 'Mint Light|#5ab8a0|#a8e6d2|#effff9|arcs|l', 'Rose Dust|#a85a6a|#e0a0aa|#fbe3e6|lines|l', 'Lime Fresh|#2a6a10|#5ab030|#c4f08a|grid|d',
    'Indigo Wave|#161a5a|#3038b0|#8c96ff|sunburst|d', 'Gold Seal|#8a6414|#d4a63c|#f6e3a1|guilloche|l', 'Steel Blue|#1a3a55|#3a6a94|#9ac0e0|cross|d', 'Charcoal Blue|#10161f|#223044|#4a6a8f|topo|d',
  ]),
  // Driving licences
  driving: D('driving', [
    'Road Blue|#0b2a6b|#1e57c0|#6fa8ff|lines|d', 'Highway Green|#073a22|#12804a|#6fe0a0|chevron|d', 'Class A Pink|#8a1f55|#d9528f|#ffc2dc|guilloche|d', 'Class B Sky|#0c4a8a|#2f8fe0|#bfe6ff|waves|d',
    'Class C Lime|#2a6a10|#5ab030|#d4f59a|stripes|d', 'Class D Amber|#8a5a0a|#e0a020|#ffe08a|rays|l', 'Heavy Red|#5a0a12|#b3162a|#ff6b78|grid|d', 'Motorbike Orange|#a8350a|#f06a1d|#ffc08a|sunburst|d',
    'Night Drive|#06081a|#141c4a|#2c3c9a|rings|d', 'Asphalt|#1b1d22|#3a3e48|#7c8494|weave|d', 'Chrome|#8a919d|#c7ccd4|#f2f4f7|brushed|l', 'Teal Lane|#073b44|#10808f|#6fe0ea|arcs|d',
    'Violet Lane|#220b4a|#4f2aa0|#a98bff|mesh|d', 'Maroon Classic|#4a0f1c|#8e1d34|#d65c78|lattice|d', 'Cream Paper|#cfc6b0|#ebe4d2|#fbf7ec|topo|l', 'Cobalt Chip|#082a5a|#0f5fb8|#3fb0ff|circuit|d',
    'Pine Road|#0a3a30|#177a63|#7ee0c0|scales|d', 'Copper Road|#5a2a12|#b0602a|#f0b07a|hex|d', 'Slate|#252a33|#4b5463|#98a3b6|cross|d', 'Rose Lane|#a85a6a|#e0a0aa|#fbe3e6|dots|l',
    'Indigo Road|#161a5a|#3038b0|#8c96ff|guilloche|d', 'Gold Licence|#8a6414|#d4a63c|#f6e3a1|lattice|l', 'Mint Road|#0a3b33|#25a98a|#b4f5df|bubbles|d', 'Ink|#08090c|#1a1d25|#3a4050|lines|d',
  ]),
  // Student, CIDB, competency cards
  education: D('education', [
    'Green Card|#0b4d22|#1f8a3d|#7ed957|rings|d', 'Campus Blue|#0c3a8a|#2670d8|#8cc4ff|grid|d', 'University Maroon|#4a0f1c|#8e1d34|#d65c78|lattice|d', 'Scholar Navy|#06153d|#10307f|#2f5fd0|guilloche|d',
    'Academy Gold|#8a6414|#d4a63c|#f6e3a1|sunburst|l', 'Library Brown|#3a2412|#7a4e2a|#c99a6a|topo|d', 'Science Teal|#073b44|#10808f|#6fe0ea|hex|d', 'Arts Violet|#220b4a|#4f2aa0|#a98bff|bubbles|d',
    'Tech Circuit|#06203f|#0f5aa8|#38c0ff|circuit|d', 'Sports Orange|#a8350a|#f06a1d|#ffc08a|chevron|d', 'Safety Yellow|#9a7a0a|#e8c21a|#fff0a0|stripes|l', 'Builder Orange|#8a3a0a|#e07020|#ffc890|cross|d',
    'Craft Red|#5a0a12|#b3162a|#ff6b78|rays|d', 'Skill Green|#054a2c|#10905a|#6fe6b0|arcs|d', 'Trade Steel|#1b232e|#3a4756|#8b9bb0|weave|d', 'Diploma Cream|#cfc6b0|#ebe4d2|#fbf7ec|lines|l',
    'Silver Pass|#8a919d|#c7ccd4|#f2f4f7|brushed|l', 'Sky Student|#2a6fb0|#7ab8ee|#e2f3ff|dots|d', 'Rose Student|#a85a6a|#e0a0aa|#fbe3e6|waves|l', 'Mint Student|#5ab8a0|#a8e6d2|#effff9|scales|l',
    'Indigo|#161a5a|#3038b0|#8c96ff|mesh|d', 'Pine|#0a3a30|#177a63|#7ee0c0|topo|d', 'Copper|#5a2a12|#b0602a|#f0b07a|guilloche|d', 'Ink Black|#08090c|#1a1d25|#3a4050|grid|d',
  ]),
  // Residence permits, work permits, passes
  visa: D('visa', [
    'Permit Blue|#0b2a6b|#1e57c0|#6fa8ff|guilloche|d', 'Residence Green|#073a22|#12804a|#6fe0a0|lattice|d', 'Work Permit Amber|#8a5a0a|#e0a020|#ffe08a|chevron|l', 'Employment Pass Navy|#06153d|#10307f|#2f5fd0|lines|d',
    'Dependant Teal|#073b44|#10808f|#6fe0ea|waves|d', 'Permanent Maroon|#4a0f1c|#8e1d34|#d65c78|rings|d', 'Border Red|#5a0a12|#b3162a|#ff6b78|rays|d', 'Silver Pass|#8a919d|#c7ccd4|#f2f4f7|brushed|l',
    'Violet Secure|#220b4a|#4f2aa0|#a98bff|mesh|d', 'Slate|#252a33|#4b5463|#98a3b6|hex|d', 'Desert|#8a6a3a|#d2b27a|#f4e4bf|stripes|l', 'Cobalt Chip|#082a5a|#0f5fb8|#3fb0ff|circuit|d',
    'Pine|#0a3a30|#177a63|#7ee0c0|scales|d', 'Orchid|#4a1a55|#9a3fb0|#e7a8f5|bubbles|d', 'Copper|#5a2a12|#b0602a|#f0b07a|topo|d', 'Ink Black|#08090c|#1a1d25|#3a4050|weave|d',
    'Sky Light|#2a6fb0|#7ab8ee|#e2f3ff|dots|d', 'Mint Light|#5ab8a0|#a8e6d2|#effff9|arcs|l', 'Rose Dust|#a85a6a|#e0a0aa|#fbe3e6|grid|l', 'Lime Fresh|#2a6a10|#5ab030|#c4f08a|cross|d',
    'Indigo Wave|#161a5a|#3038b0|#8c96ff|sunburst|d', 'Gold Seal|#8a6414|#d4a63c|#f6e3a1|guilloche|l', 'Steel Blue|#1a3a55|#3a6a94|#9ac0e0|lines|d', 'Charcoal|#10161f|#223044|#4a6a8f|topo|d',
  ]),
  // Insurance cards
  insurance: D('insurance', [
    'Shield Blue|#0b2a6b|#1e57c0|#6fa8ff|guilloche|d', 'Care Teal|#073b44|#10808f|#6fe0ea|waves|d', 'Life Green|#073a22|#12804a|#6fe0a0|arcs|d', 'Family Orange|#8a3a0a|#e07020|#ffc890|sunburst|d',
    'Health Red|#5a0a12|#b3162a|#ff6b78|cross|d', 'Motor Slate|#252a33|#4b5463|#98a3b6|hex|d', 'Travel Sky|#2a6fb0|#7ab8ee|#e2f3ff|dots|d', 'Premier Gold|#8a6414|#d4a63c|#f6e3a1|lattice|l',
    'Platinum Plan|#8a919d|#c7ccd4|#f2f4f7|brushed|l', 'Basic Cream|#cfc6b0|#ebe4d2|#fbf7ec|lines|l', 'Navy Cover|#06153d|#10307f|#2f5fd0|rings|d', 'Violet Secure|#220b4a|#4f2aa0|#a98bff|mesh|d',
    'Mint Wellness|#5ab8a0|#a8e6d2|#effff9|bubbles|l', 'Rose Care|#a85a6a|#e0a0aa|#fbe3e6|topo|l', 'Maroon Trust|#4a0f1c|#8e1d34|#d65c78|chevron|d', 'Pine Plan|#0a3a30|#177a63|#7ee0c0|scales|d',
    'Cobalt Chip|#082a5a|#0f5fb8|#3fb0ff|circuit|d', 'Copper|#5a2a12|#b0602a|#f0b07a|stripes|d', 'Indigo|#161a5a|#3038b0|#8c96ff|grid|d', 'Lime Fresh|#2a6a10|#5ab030|#c4f08a|lines|d',
    'Orchid|#4a1a55|#9a3fb0|#e7a8f5|weave|d', 'Steel Blue|#1a3a55|#3a6a94|#9ac0e0|guilloche|d', 'Ink Black|#08090c|#1a1d25|#3a4050|hex|d', 'Charcoal Blue|#10161f|#223044|#4a6a8f|topo|d',
  ]),
  // Health and medical cards
  medical: D('medical', [
    'Clinic Teal|#064a3f|#13a08a|#b7f2e6|cross|d', 'Hospital Blue|#0b2a6b|#1e57c0|#6fa8ff|lines|d', 'Care Rose|#8a1f55|#d9528f|#ffc2dc|bubbles|d', 'Heart Red|#5a0a12|#b3162a|#ff6b78|waves|d',
    'Green Cross|#073a22|#12804a|#6fe0a0|cross|d', 'Calm Sky|#2a6fb0|#7ab8ee|#e2f3ff|dots|d', 'Mint Care|#5ab8a0|#a8e6d2|#effff9|arcs|l', 'Lilac Health|#4a2a8a|#8a62d8|#d8c4ff|mesh|d',
    'Pediatric Yellow|#9a7a0a|#e8c21a|#fff0a0|dots|l', 'Dental White|#c9ced6|#eceff3|#ffffff|topo|l', 'Eye Care Indigo|#161a5a|#3038b0|#8c96ff|rings|d', 'Maternity Peach|#a85a3a|#f0a080|#ffe0d0|scales|l',
    'Navy Plan|#06153d|#10307f|#2f5fd0|guilloche|d', 'Gold Plan|#8a6414|#d4a63c|#f6e3a1|lattice|l', 'Silver Plan|#8a919d|#c7ccd4|#f2f4f7|brushed|l', 'Slate|#252a33|#4b5463|#98a3b6|hex|d',
    'Pine|#0a3a30|#177a63|#7ee0c0|chevron|d', 'Orchid|#4a1a55|#9a3fb0|#e7a8f5|sunburst|d', 'Copper|#5a2a12|#b0602a|#f0b07a|stripes|d', 'Cobalt Chip|#082a5a|#0f5fb8|#3fb0ff|circuit|d',
    'Cream Paper|#cfc6b0|#ebe4d2|#fbf7ec|grid|l', 'Maroon|#4a0f1c|#8e1d34|#d65c78|weave|d', 'Steel Blue|#1a3a55|#3a6a94|#9ac0e0|lines|d', 'Ink Black|#08090c|#1a1d25|#3a4050|topo|d',
  ]),
  // Employee ID cards
  employment: D('employment', [
    'Corporate Blue|#0b2a6b|#1e57c0|#6fa8ff|lines|d', 'Office Navy|#06153d|#10307f|#2f5fd0|grid|d', 'Startup Violet|#220b4a|#4f2aa0|#a98bff|mesh|d', 'Tech Circuit|#06203f|#0f5aa8|#38c0ff|circuit|d',
    'Factory Orange|#8a3a0a|#e07020|#ffc890|chevron|d', 'Safety Yellow|#9a7a0a|#e8c21a|#fff0a0|stripes|l', 'Site Green|#073a22|#12804a|#6fe0a0|hex|d', 'Hospital Teal|#073b44|#10808f|#6fe0ea|cross|d',
    'Bank Gold|#8a6414|#d4a63c|#f6e3a1|lattice|l', 'Retail Red|#5a0a12|#b3162a|#ff6b78|rays|d', 'Studio Pink|#8a1f55|#d9528f|#ffc2dc|bubbles|d', 'School Maroon|#4a0f1c|#8e1d34|#d65c78|guilloche|d',
    'Graphite|#101114|#2a2d34|#555b68|weave|d', 'Silver Staff|#8a919d|#c7ccd4|#f2f4f7|brushed|l', 'Cream Paper|#cfc6b0|#ebe4d2|#fbf7ec|lines|l', 'Pine|#0a3a30|#177a63|#7ee0c0|scales|d',
    'Sky Light|#2a6fb0|#7ab8ee|#e2f3ff|dots|d', 'Mint Light|#5ab8a0|#a8e6d2|#effff9|arcs|l', 'Copper|#5a2a12|#b0602a|#f0b07a|topo|d', 'Indigo|#161a5a|#3038b0|#8c96ff|sunburst|d',
    'Orchid|#4a1a55|#9a3fb0|#e7a8f5|waves|d', 'Slate|#252a33|#4b5463|#98a3b6|rings|d', 'Steel Blue|#1a3a55|#3a6a94|#9ac0e0|cross|d', 'Ink Black|#08090c|#1a1d25|#3a4050|hex|d',
  ]),
};
export const deckOf = (cat: string): Design[] => DECKS[cat] || DECKS.idcard;
