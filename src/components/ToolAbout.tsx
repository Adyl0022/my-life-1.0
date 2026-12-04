import React from 'react';
import { View } from 'react-native';
import { Text } from './Txt';

// A short plain-words card at the top of every tool: what it does, and when it is useful.
// The tool names come from AI Studio (by title) and PDF Tools (by key).
export const AI_ABOUT: Record<string, [string, string]> = {
  'Read aloud': ['The phone reads the words of a paper out loud, in the language it finds.', 'Useful when your eyes are tired, or when you want to listen to a letter while you do something else.'],
  'Export words': ['Saves the words found on a paper as a Word, text or similar file you can share.', 'Useful when you need to copy or edit the writing from a photo. For a PDF file, use PDF to Word in PDF Tools.'],
  'Summary': ['Picks the most important lines of a paper and shows them as a short summary.', 'Useful for a long letter, contract or notice when you only want the main points.'],
  'Translate a paper': ['Turns the words of a paper into another language, on this phone.', 'Useful for a paper in a language you do not read. Check names and numbers yourself.'],
  'Search inside papers': ['Finds a word, name or number inside the words of all your saved papers.', 'Useful when you remember a detail but not which paper it was in.'],
  'Key details': ['Finds dates, amounts, emails and phone numbers inside a paper and lists them.', 'Useful to pick out the due date or amount without reading the whole paper.'],
  'Ask a paper': ['You type a question and it shows the lines of the paper that match it, word for word.', 'Useful to check one thing, like "when does it end?". It quotes the paper and never makes up an answer.'],
  'Compare two papers': ['Puts two papers side by side and shows what is the same and what is different.', 'Useful for two versions of a contract, or this year\'s and last year\'s bill.'],
};
export const PDF_ABOUT: Record<string, [string, string]> = {
  toword: ['Turns a PDF into a Word file you can edit.', 'Works best on PDFs made from a document. A scan is a picture, so use Make searchable first.'],
  toexcel: ['Turns the tables in a PDF into Excel cells.', 'Useful for a bank statement or a price list.'],
  topics: ['Saves every page of a PDF as a picture (JPG or PNG).', 'Useful to share one page in a chat, or to use a page in a slide.'],
  toppt: ['Turns every page of a PDF into a PowerPoint slide.', 'Useful when you need to present a PDF.'],
  pics: ['Puts pictures or photos into one PDF, one picture per page.', 'Useful for scans, receipts and photos of a paper.'],
  words: ['Makes a PDF from the words saved from a paper you snapped or uploaded.', 'Useful to keep the writing of a paper as a clean file.'],
  ocr: ['Reads the words of a scanned PDF so they can be searched and selected.', 'Useful for a PDF that is only a picture of a paper.'],
  compress: ['Makes a PDF smaller so it is easier to send or upload.', 'Useful when a site or email says the file is too big.'],
  size: ['Changes the page size, such as A4 or Letter.', 'Useful when a form asks for a certain paper size.'],
  zip: ['Packs several files into one ZIP file.', 'Useful to send many files in one go.'],
  merge: ['Joins several PDF files into one file, in the order you choose.', 'Useful to put an application and its papers into one file.'],
  split: ['Cuts one PDF into several smaller files.', 'Useful to send only some parts of a long file.'],
  extract: ['Keeps only the pages you choose and makes a new PDF.', 'Useful to share just the page you need.'],
  remove: ['Takes pages out of a PDF and makes a new file without them.', 'Useful to drop blank or private pages before you send it.'],
  rotate: ['Turns pages around, such as a sideways scan.', 'Useful to fix a page that opens upside down.'],
  organize: ['Moves pages, copies them or adds blank ones.', 'Useful to put pages in the right order.'],
  sign: ['Puts a picture, such as your signature or a stamp, on a page.', 'Useful to sign a form without printing it.'],
  form: ['Fills in the boxes of a PDF form.', 'Useful for forms that have boxes you can type in.'],
  numbers: ['Adds a page number to every page.', 'Useful for long documents.'],
  mark: ['Puts words, such as COPY, across every page.', 'Useful to show a copy is only for one purpose.'],
  crop: ['Trims the white edges of every page.', 'Useful to remove wide margins or the edge of a scan.'],
  headfoot: ['Adds text at the top and bottom of every page.', 'Useful for a title, a name or a reference on each page.'],
  info: ['Shows and changes the hidden labels inside a PDF, such as its title and author.', 'Useful to take your name off before you share a file.'],
  lock: ['Puts a password on a PDF so only people with it can open it.', 'Useful for private papers. Keep the password safe, it cannot be recovered.'],
  unlock: ['Removes the password from a PDF you can already open.', 'Useful so you do not have to type the password each time.'],
};

export function ToolAbout({ what }: { what?: [string, string] }) {
  if (!what) return null;
  return (
    <View style={{ marginTop: 14, padding: 14, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(142,168,255,.45)', backgroundColor: 'rgba(142,168,255,.1)' }}>
      <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.4 }}>WHAT THIS DOES</Text>
      <Text style={{ color: '#fff', fontSize: 14, fontWeight: '700', lineHeight: 20, marginTop: 4 }}>{what[0]}</Text>
      <Text style={{ color: 'rgba(255,255,255,.68)', fontSize: 12.5, lineHeight: 18, marginTop: 6 }}>{what[1]}</Text>
    </View>
  );
}
