// Dwit stage 6a-3: edit and delete transactions by command — which transaction is meant (the last one recorded, the
// newest that matches, a choice when similar ones are close together), a preview with what changes or a red [Hapus],
// whole receipts, screens for a debt's opening loan / an investment, and categories that are remembered.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ask, makeLex } from '../src/ask/index.ts';
import { readEditCmd } from '../src/ask/editcmd.ts';
import { readCommand } from '../src/ask/command.ts';
import type { Tx, Wallet } from '../src/model.ts';

const TODAY = '2026-12-06';
const WALLETS: Wallet[] = [
  { id: 'bsb', name: 'BSB', short: 'B', group: 'Bank', color: '#1E6FD9', init: 3_000_000, order: 0, aliases: ['bsb'], book: 'pribadi' },
  { id: 'tunai', name: 'Tunai', short: 'T', group: 'Tunai', color: '#0F9D58', init: 500_000, order: 1, aliases: ['tunai', 'cash'], book: 'pribadi' },
  { id: 'gopay', name: 'GoPay', short: 'G', group: 'E-wallet', color: '#00AED6', init: 200_000, order: 2, aliases: ['gopay'], book: 'pribadi' },
  { id: 'ajaib', name: 'Ajaib', short: 'A', group: 'Sekuritas', color: '#0EA5E9', init: 0, order: 90, aliases: ['ajaib'], book: 'pribadi' },
];
let n = 0;
const tx = (o: Partial<Tx> & Pick<Tx, 'date' | 'amount' | 'note'>): Tx => ({ id: 't' + ++n, type: 'out', cat: 'makan', sub: 'Makan', wallet: 'tunai', to: null, book: 'pribadi', createdAt: 1000 + n, updatedAt: 1000 + n, ...o });
const TXS: Tx[] = [
  tx({ id: 'servis', date: '2026-10-01', amount: 300_000, note: 'Servis motor', cat: 'transport', sub: 'Servis', wallet: 'bsb' }),
  tx({ id: 'pinjam', date: '2026-11-20', amount: 1_000_000, note: 'Pinjam dari Budi', type: 'tf', cat: null, sub: null, wallet: 'debt-d1', to: 'bsb', debt: 'd1', debtInit: true }),
  tx({ id: 'bbca', date: '2026-11-25', amount: 900_000, note: 'Beli BBCA', type: 'tf', cat: null, sub: null, wallet: 'bsb', to: 'ajaib', inv: 'a1' }),
  tx({ id: 'b1', date: '2026-12-01', amount: 15_000, note: 'Bakso' }),
  tx({ id: 'netflix', date: '2026-12-01', amount: 54_000, note: 'Netflix', cat: 'hiburan', sub: 'Langganan', wallet: 'bsb', rec: 'r1' }),
  tx({ id: 'gaji', date: '2026-12-01', amount: 8_000_000, note: 'Gaji', type: 'in', cat: 'gaji', sub: 'Gaji bulanan', wallet: 'bsb' }),
  tx({ id: 'cicil', date: '2026-12-03', amount: 500_000, note: 'Bayar cicilan motor', cat: 'tagihan', sub: 'Cicilan & paylater', wallet: 'bsb', debt: 'd2' }),
  tx({ id: 'b2', date: '2026-12-04', amount: 20_000, note: 'Bakso' }),
  tx({ id: 'esteh', date: '2026-12-05', amount: 5_000, note: 'Es teh', sub: 'Kopi & minuman', wallet: 'gopay' }),
  tx({ id: 'tf', date: '2026-12-06', amount: 100_000, note: 'BSB → GoPay', type: 'tf', cat: null, sub: null, wallet: 'bsb', to: 'gopay' }),
  tx({ id: 'fee', date: '2026-12-06', amount: 2_500, note: 'Biaya admin · BSB → GoPay', cat: 'biaya', sub: 'Biaya transfer', wallet: 'bsb', feeOf: 'tf' }),
  tx({ id: 'r1a', date: '2026-12-06', amount: 50_000, note: 'Indomaret · Sabun', cat: 'belanja', sub: 'Kebutuhan harian', wallet: 'gopay', rcpt: 'R1', rcptName: 'Belanja Indomaret', items: [{ name: 'Sabun mandi', amount: 50_000 }] }),
  tx({ id: 'r1b', date: '2026-12-06', amount: 30_000, note: 'Indomaret · Roti', cat: 'makan', sub: 'Jajan', wallet: 'gopay', rcpt: 'R1', rcptName: 'Belanja Indomaret', items: [{ name: 'Roti tawar', amount: 30_000 }] }),
  tx({ id: 'b3', date: '2026-12-06', amount: 15_000, note: 'Bakso' }),
];
const DEBTS = [
  { id: 'd1', kind: 'utang' as const, name: 'Budi', amount: 1_000_000, date: '2026-11-20', due: '', monthly: 0, wallet: 'bsb', note: '', createdAt: 0 },
  { id: 'd2', kind: 'utang' as const, name: 'Kredit motor', amount: 6_000_000, date: '2026-06-10', due: '2027-06-10', monthly: 500_000, wallet: '', note: '', createdAt: 0 },
];
const ASSETS = [{ id: 'a1', type: 'saham', name: 'BBCA', code: 'BBCA', price: 9000, priceAt: '', createdAt: 0 }];
const mk = (txs = TXS) => ({ today: TODAY, lex: makeLex(txs, WALLETS), book: 'pribadi', books: ['pribadi'], nick: '', wallet: (id: string) => id, bookName: (id: string) => id, walletsFull: WALLETS, assets: ASSETS as never, debts: DEBTS, goals: [], budgets: {}, rules: [] });
const env = mk();
const A = (q: string, e = env) => ask(q, e).answer;
const rows = (q: string, e = env) => A(q, e).plan!.rows.map(([k, v]) => `${k}: ${v}`);

test('reading edit and delete commands', () => {
  assert.deepEqual(readEditCmd('hapus yang barusan'), { op: 'del', target: 'yang barusan' });
  assert.deepEqual(readEditCmd('tolong hapus bakso tadi ya'), { op: 'del', target: 'bakso tadi' });
  assert.deepEqual(readEditCmd('yang barusan hapus aja'), { op: 'del', target: 'yang barusan' });
  assert.deepEqual(readEditCmd('hapus semua transaksi hari ini'), { op: 'del', target: 'semua transaksi hari ini', all: true });
  assert.deepEqual(readEditCmd('ubah bakso tadi jadi 20rb'), { op: 'edit', target: 'bakso tadi', value: '20rb' });
  assert.deepEqual(readEditCmd('ubah kategori es teh kemarin jadi jajan'), { op: 'edit', target: 'es teh kemarin', field: 'cat', value: 'jajan' });
  assert.deepEqual(readEditCmd('ubah bakso tadi kategorinya jadi jajan'), { op: 'edit', target: 'bakso tadi', field: 'cat', value: 'jajan' });
  assert.deepEqual(readEditCmd('ganti dompet yang barusan ke gopay'), { op: 'edit', target: 'yang barusan', field: 'wallet', value: 'gopay' });
  assert.deepEqual(readEditCmd('pindahkan bakso tadi ke kemarin'), { op: 'edit', target: 'bakso tadi', value: 'kemarin' });
  assert.deepEqual(readEditCmd('yang barusan harusnya pakai gopay'), { op: 'edit', target: 'yang barusan', value: 'pakai gopay' });
  assert.deepEqual(readEditCmd('bakso tadi salah harusnya 20rb'), { op: 'edit', target: 'bakso tadi', value: '20rb' });
  assert.deepEqual(readEditCmd('ubah yang barusan pakai gopay'), { op: 'edit', target: 'yang barusan', value: 'pakai gopay' });
  assert.deepEqual(readEditCmd('ubah tanggal jadi kemarin'), { op: 'edit', target: 'yang barusan', field: 'date', value: 'kemarin' });
  assert.deepEqual(readEditCmd('ubah tx-1a2b3c4d-9f jadi 20rb'), { op: 'edit', target: 'tx', value: '20rb', id: '1a2b3c4d-9f' });
  assert.deepEqual(readEditCmd('edit bakso tadi'), { op: 'edit', target: 'bakso tadi', value: '' });
  // not edits: a purchase, a transfer, budgets and goals (plan commands), questions, settings
  for (const q of ['ganti oli 150rb', 'ganti oli tadi 150rb', 'ganti ban tadi pakai gopay', 'ganti oli tadi', 'pindahkan 500rb dari bsb ke gopay', 'hapus anggaran hiburan', 'ubah target liburan jadi 10jt', 'berapa bakso tadi', 'kapan terakhir beli bakso', 'ubah tema jadi gelap', 'hapus ajaran kopken', 'harusnya aku nabung 1jt'])
    assert.equal(readEditCmd(q), null, q);
  assert.equal(readCommand('hapus yang barusan', 'hapus yang barusan')?.kind, 'edit');
  assert.equal(readCommand('hapus anggaran hiburan', 'hapus anggaran hiburan')?.kind, 'plan');
});

test('which transaction: the last recorded, the newest match, or a choice', () => {
  // "yang barusan" = the last one recorded (not the newest date); other recent ones offered as "Bukan, …"
  assert.equal(A('hapus yang barusan').text, 'Hapus Bakso? Cek dulu ya:');
  assert.deepEqual(rows('hapus yang barusan'), ['Transaksi: Bakso', 'Jumlah: 15rb', 'Kategori: Makan & Minum · Makan', 'Dompet: Tunai', 'Tanggal: 6 Des']);
  assert.deepEqual(A('hapus yang barusan').plan!.payload, { op: 'txDel', ids: ['b3'], what: 'Bakso' });
  assert.equal(A('hapus yang barusan').plan!.danger, true);
  assert.deepEqual(A('hapus yang barusan').next!.map((x) => x.label), ['Bukan, Belanja Indomaret 80rb · 6 Des', 'Bukan, BSB → GoPay 100rb · 6 Des']);
  // "bakso tadi" = the newest bakso (today); "bakso kemarin lusa" = that day
  assert.deepEqual(A('hapus bakso tadi').plan!.payload.ids, ['b3']);
  assert.deepEqual(A('hapus bakso kemarin lusa').plan!.payload.ids, ['b2']);
  assert.deepEqual(A('hapus bakso 20rb').plan!.payload.ids, ['b2']);
  // "bakso" alone, two different ones within days: which one?
  const ch = A('hapus bakso');
  assert.equal(ch.text, 'Ada beberapa “bakso” beberapa hari ini. Yang mana yang mau dihapus?');
  assert.deepEqual(ch.next!.map((x) => x.label), ['Bakso 15rb · 6 Des', 'Bakso 20rb · 4 Des']);
  assert.deepEqual(A(ch.next![1].ask).plan!.payload.ids, ['b2']);
  // words found in a receipt's products; nothing found
  assert.deepEqual(A('hapus roti tadi').plan!.payload.ids, ['r1a', 'r1b']);
  assert.equal(A('hapus martabak tadi').text, 'Aku belum nemu transaksi “martabak”.');
  // an admin fee is never the one meant (it goes with its transfer)
  assert.deepEqual(A('hapus transfer tadi').plan!.payload.ids, ['tf']);
});

test('delete: whole receipts, admin fees, debts, routines, old ones', () => {
  assert.deepEqual(rows('hapus belanja indomaret tadi'), ['Struk: Belanja Indomaret', 'Jumlah: 80rb', 'Isi: 2 bagian: Belanja, Makan & Minum', 'Dompet: GoPay', 'Tanggal: 6 Des']);
  assert.equal(A('hapus belanja indomaret tadi').plan!.warn, 'Struk ini dibagi per kategori — 2 bagiannya ikut terhapus semua.');
  assert.deepEqual(A('hapus belanja indomaret tadi').plan!.open, { to: 'rcpt', id: 'R1' });
  assert.deepEqual(rows('hapus transfer tadi'), ['Transaksi: BSB → GoPay', 'Jumlah: 100rb', 'Transfer: BSB → GoPay', 'Tanggal: 6 Des']);
  assert.equal(A('hapus transfer tadi').plan!.warn, 'Biaya admin 2,5rb ikut terhapus.');
  assert.equal(A('hapus bayar cicilan motor').plan!.warn, 'Sisa utang ke Kredit motor bertambah lagi 500rb.');
  assert.equal(A('hapus netflix').plan!.warn, 'Ini dari transaksi rutin — jadwal rutinnya tetap jalan.');
  assert.equal(A('hapus servis motor').plan!.warn, 'Transaksi ini dari 1 Okt — lebih dari 30 hari lalu. Pastikan memang yang ini ya.');
  assert.equal(A('hapus semua transaksi hari ini').text, 'Biar aman, aku hapus satu per satu ya. Sebut yang mana, misalnya “hapus bakso tadi” atau “hapus yang barusan”.');
});

test('screens of their own: a debt opening loan, an investment, editing a split receipt', () => {
  const d = A('hapus pinjam dari budi');
  assert.equal(d.text, 'Pinjam dari Budi itu catatan awal utang ke Budi. Hapusnya lewat layar utang ya, biar sisanya ikut benar — kubuka sekarang.');
  assert.deepEqual(d.cmd, { kind: 'open', to: 'debt', id: 'd1', label: 'Budi' });
  assert.deepEqual(A('ubah beli bbca jadi 1jt').cmd, { kind: 'open', to: 'asset', id: 'a1', label: 'BBCA' });
  const r = A('ubah belanja indomaret tadi jadi 90rb');
  assert.equal(r.text, 'Belanja Indomaret itu struk yang dibagi per kategori (2 bagian). Ubahnya di layar struk ya — kubuka sekarang.');
  assert.deepEqual(r.cmd, { kind: 'open', to: 'rcpt', id: 'R1', label: 'Belanja Indomaret' });
});

test('edit: amount, category (remembered), wallet, date, note', () => {
  assert.equal(A('ubah bakso tadi jadi 20rb').text, 'Ubah Bakso — cek dulu ya:');
  assert.deepEqual(rows('ubah bakso tadi jadi 20rb'), ['Transaksi: Bakso · 6 Des', 'Jumlah: 15rb → 20rb']);
  assert.deepEqual(A('ubah bakso tadi jadi 20rb').plan!.payload, { op: 'txEdit', id: 'b3', patch: { amount: 20_000 }, what: 'Bakso' });
  assert.deepEqual(A('yang barusan harusnya 18').plan!.payload.patch, { amount: 18_000 });
  // category: the word is learned like a correction in the form
  const c = A('ubah kategori es teh kemarin jadi jajan');
  assert.deepEqual(c.plan!.rows.map(([k, v]) => `${k}: ${v}`), ['Transaksi: Es teh · 5 Des', 'Subkategori: Kopi & minuman → Jajan']);
  assert.deepEqual(c.plan!.payload, { op: 'txEdit', id: 'esteh', patch: { cat: 'makan', sub: 'Jajan' }, what: 'Es teh', learn: { key: 'teh', cat: 'makan', sub: 'Jajan' } });
  assert.equal(c.plan!.warn, 'Lain kali “teh” langsung masuk Makan & Minum · Jajan.');
  assert.deepEqual(A('pindahkan es teh ke kategori jajan').plan!.payload.patch, { cat: 'makan', sub: 'Jajan' });
  assert.deepEqual(rows('pindahkan servis motor ke kategori kesehatan')[1], 'Kategori: Transportasi → Kesehatan · Obat');
  assert.equal(A('pindahkan servis motor ke kategori kesehatan').plan!.warn, 'Lain kali “servis motor” langsung masuk Kesehatan · Obat. Transaksi ini dari 1 Okt — lebih dari 30 hari lalu. Pastikan memang yang ini ya.');
  // wallet, date, both at once
  assert.deepEqual(A('yang barusan harusnya pakai gopay').plan!.payload.patch, { wallet: 'gopay' });
  assert.deepEqual(rows('pindahkan bakso tadi ke kemarin'), ['Transaksi: Bakso · 6 Des', 'Tanggal: 6 Des → 5 Des']);
  assert.deepEqual(A('ubah bakso tadi jadi 20rb pakai gopay').plan!.payload.patch, { amount: 20_000, wallet: 'gopay' });
  assert.deepEqual(A('ubah tanggal yang barusan jadi tanggal 3').plan!.payload.patch, { date: '2026-12-03' });
  // note: said as such, or a name that is nothing else
  assert.deepEqual(A('ganti catatan yang barusan jadi bakso malang').plan!.payload.patch, { note: 'Bakso malang' });
  assert.deepEqual(A('ubah bakso tadi jadi mie ayam').plan!.payload.patch, { note: 'Mie ayam' });
  assert.deepEqual(A('Ganti nama yang barusan jadi Bakso Pak Kumis ya').plan!.payload.patch, { note: 'Bakso Pak Kumis' });
  assert.deepEqual(A('ganti bakso tadi jadi 25rb').plan!.payload.patch, { amount: 25_000 });
  // transfers: which side, no category
  const tw = A('ubah dompet transfer tadi jadi tunai');
  assert.equal(tw.text, 'Tunai jadi dompet asal atau tujuan transfernya?');
  assert.deepEqual(A(tw.next![0].ask).plan!.payload.patch, { wallet: 'tunai' });
  assert.deepEqual(A(tw.next![1].ask).plan!.payload.patch, { to: 'tunai' });
  assert.equal(A('ubah kategori transfer tadi jadi jajan').text, 'Transfer nggak punya kategori — yang bisa diubah jumlah, dompet, tanggal, atau catatannya.');
  // the routine and the old one say so
  assert.equal(A('ubah netflix jadi 65rb').plan!.warn, 'Ini dari transaksi rutin — jadwal rutinnya tidak ikut berubah.');
});

test('edit: what is missing or wrong', () => {
  assert.match(A('edit bakso tadi').text, /^Bakso \(15rb, 6 Des\)\. Mau diubah apanya\?/);
  assert.equal(A('edit bakso tadi').next![0].label, 'Buka transaksinya');
  assert.deepEqual(A(A('edit bakso tadi').next![0].ask).cmd, { kind: 'open', what: 'tx-b3', to: 'tx', id: 'b3', mk: undefined, label: 'transaksinya' });
  assert.equal(A('ubah kategori bakso tadi jadi gaji').text, 'Gaji itu kategori pemasukan, sedangkan Bakso pengeluaran.');
  assert.equal(A('ubah kategori bakso tadi jadi xyz').text, 'Kategori “xyz” belum kukenal. Coba nama kategori atau subkategori, misalnya “jajan” atau “transport”.');
  assert.equal(A('yang barusan harusnya pakai dana').text, 'Dompet “dana” belum kukenal. Dompet yang ada: BSB, Tunai, GoPay.');
  assert.equal(A('ubah bakso tadi jadi 15rb').text, 'Nggak ada yang berubah — Bakso memang sudah begitu.');
  assert.equal(A('ubah dompet transfer tadi jadi ke bsb').text, 'Dompet asal dan tujuan transfer jadi sama — nggak bisa.');
});
