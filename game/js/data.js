// ゲームの中身のデータ。数字を変えると難しさが変わる
export const SKILLS = ['音色', 'リズム感', '音程', '技術', '表現力'];
export const PARTS = { f: 'フルート', c: 'クラリネット', s: 'サックス', h: 'ホルン', t: 'トランペット', b: 'トロンボーン', u: '低音', p: '打楽器' };
export const TRAITS = {
  hard: ['努力家', 'よく伸びるが、疲れをためやすい'], stage: ['本番に強い', '大会や演奏会で力を出す'], shy: ['あがり症', '本番で崩れやすい。出番を重ねると克服する'],
  mood: ['盛り上げ役', 'まわりのやる気を上げる'], rival: ['負けず嫌い', '同じ楽器に仲間がいるとよく伸びる'], calm: ['マイペース', 'やる気が上がりにくく、下がりにくい'],
};
// need:求められる力[音色,リズム感,音程,技術,表現力] w:曲が目立たせる力の重み power:必要な総合力 size:合う人数 key:活躍するパート
export const SONGS = [
  { id: 'path', name: '朝もやの小径', lv: 1, need: [26, 16, 24, 12, 26], w: [3, 1, 2, 1, 3], power: 260, size: [6, 20], key: 'c', cost: 10000, text: 'ゆったりした歌が続く。音の美しさがそのまま出る。' },
  { id: 'dance', name: '小さな村の踊り', lv: 1, need: [18, 28, 18, 22, 20], w: [1, 4, 1, 2, 2], power: 260, size: [6, 22], key: 's', cost: 10000, text: '弾むリズムの舞曲。そろうと一気に楽しくなる。' },
  { id: 'choral', name: '月夜のコラール', lv: 2, need: [36, 20, 38, 16, 34], w: [3, 1, 4, 0, 2], power: 380, size: [8, 24], key: 'h', cost: 12000, text: '和音の響きで聴かせる。音程の甘さは隠せない。' },
  { id: 'fanfare', name: '風のファンファーレ', lv: 2, need: [36, 34, 34, 30, 26], w: [3, 3, 2, 2, 0], power: 520, size: [14, 34], key: 't', cost: 12000, text: '金管が輝く明るい曲。トランペットの見せ場が多い。' },
  { id: 'clock', name: 'からくり時計の街', lv: 3, need: [40, 54, 42, 54, 38], w: [1, 4, 1, 3, 1], power: 720, size: [12, 34], key: 'p', cost: 15000, text: '細かい音が歯車のようにかみ合う。技術とリズムの曲。' },
  { id: 'letter', name: '海を渡る手紙', lv: 3, need: [54, 38, 50, 38, 56], w: [3, 1, 2, 0, 4], power: 1000, size: [20, 45], key: 's', cost: 15000, text: '大きな波のような盛り上がり。表現力が問われる。' },
  { id: 'eight', name: '八つの風の対話', lv: 4, need: [66, 60, 68, 62, 66], w: [2, 2, 3, 1, 2], power: 720, size: [8, 20], key: 'f', cost: 18000, text: '少人数のための難曲。一人一人が主役になる。' },
  { id: 'castle', name: '炎の城塞', lv: 4, need: [62, 64, 60, 66, 54], w: [2, 3, 1, 3, 1], power: 1900, size: [30, 55], key: 'b', cost: 18000, text: '大人数の迫力で押す曲。人数が足りないと寂しく響く。' },
  { id: 'tree', name: '千年の樹', lv: 5, need: [76, 72, 76, 74, 78], w: [2, 2, 2, 2, 2], power: 2700, size: [35, 55], key: 'u', cost: 20000, text: '全国大会の強豪が選ぶ大曲。すべての力が求められる。' },
];
// 持ち曲(行事と定期演奏会で使う)
export const TUNES = {
  school: { name: '校歌', kind: '式典' }, sail: { name: '行進曲「青い帆」', kind: '本格' }, shop: { name: 'ひだまり商店街', kind: '懐かしい' },
  rocket: { name: 'ロケット・サマー', kind: 'ポップ' }, forest: { name: '森の音楽隊', kind: '子ども向け' }, star: { name: '星降る夜に', kind: 'ポップ' },
};
const at = (m, w) => ((m + 8) % 12) * 4 + w - 1;
export const WHEN = { join: at(4, 3), song: at(5, 1), team: at(6, 4), camp: at(7, 3), leader: at(11, 1), plan: at(11, 1), ens: at(11, 3), concert: at(3, 3) };
export const YEARS = 10;
export const CONTESTS = [
  { w: at(7, 4), name: '地区大会', mean: 41, sd: 6, pass: 4, cost: 20000, ride: 1000 }, { w: at(8, 2), name: '県大会', mean: 55, sd: 6, pass: 3, cost: 20000, ride: 2000 },
  { w: at(8, 4), name: '支部大会', mean: 70, sd: 6, pass: 2, cost: 25000, ride: 6000 }, { w: at(10, 4), name: '全国大会', mean: 83, sd: 5, pass: 0, cost: 30000, ride: 22000 },
];
// like:喜ばれる曲の種類 pay:謝礼 car:運搬費 得られるもの:rep評判 image印象 trust信頼 mood tired
export const EVENTS = [
  { id: 'welcome', w: at(4, 2), name: '新入生歓迎演奏', must: true, like: ['ポップ', '本格', '式典'], rep: 6, image: 6, place: 'room', text: '出来がよいほど、来週の新入部員が増えます。' },
  { id: 'spring', w: at(5, 3), name: '春まつり', like: ['懐かしい', 'ポップ'], pay: 20000, car: 15000, trust: 8, image: 2, place: 'yard', text: '商店街からの依頼です。' },
  { id: 'junior', w: at(6, 2), name: '中学校での演奏', like: ['ポップ', '本格'], pay: 0, car: 15000, image: 9, trust: 3, place: 'yard', text: '来年の新入部員につながるかもしれません。' },
  { id: 'baseball', w: at(7, 2), name: '野球応援', must: true, like: ['ポップ', '本格', '式典'], image: 5, mood: 5, tired: 12, place: 'yard', text: '暑い日です。疲れがたまります。' },
  { id: 'summer', w: at(8, 1), name: '夏まつり', like: ['懐かしい', 'ポップ'], pay: 30000, car: 15000, trust: 8, tired: 5, place: 'yard', text: '大会の時期と重なります。無理は禁物です。' },
  { id: 'culture', w: at(9, 2), name: '文化祭', must: true, like: ['ポップ', '子ども向け'], image: 8, mood: 7, place: 'hall', text: '全校生徒の前で演奏します。' },
  { id: 'senior', w: at(9, 3), name: '敬老会での演奏', like: ['懐かしい', '式典'], pay: 20000, car: 15000, trust: 9, skill: 4, place: 'hall', text: '懐かしい曲が喜ばれます。' },
  { id: 'city', w: at(10, 2), name: '市の音楽祭', like: ['本格'], pay: 0, car: 15000, rep: 9, trust: 3, place: 'hall', text: '耳の肥えたお客さんが集まります。' },
  { id: 'element', w: at(11, 2), name: '小学校の音楽教室', like: ['子ども向け', 'ポップ'], pay: 20000, car: 15000, trust: 9, image: 3, place: 'yard', text: '子どもたちが楽しみに待っています。' },
  { id: 'xmas', w: at(12, 3), name: 'クリスマス演奏', like: ['ポップ', '懐かしい'], pay: 30000, car: 15000, trust: 6, image: 4, place: 'yard', text: '商店街の冬の恒例行事です。' },
  { id: 'joint', w: at(2, 2), name: '合同演奏会', like: ['本格', 'ポップ'], pay: 0, car: 15000, rep: 6, skill: 3, mood: 3, place: 'hall', text: 'ほかの学校と一緒に、互いの音から学びます。' },
  { id: 'gradu', w: at(3, 1), name: '卒業式の演奏', must: true, like: ['式典'], trust: 5, mood: 2, place: 'hall', text: '3年生を送り出す大切な演奏です。' },
];
// 部門:小編成は代表になりやすいが、支部大会が最後。easy=各大会でどれだけ点の目安が下がるか
export const DIVS = {
  small: { name: '小編成の部', max: 30, last: 2, easy: [7, 9, 11], pts: [4, 9, 15], text: '30人まで。代表に届きやすく、支部大会が最後の舞台。' },
  open: { name: '大編成の部', max: 55, last: 3, easy: [0, 0, 0, 0], pts: [5, 10, 20, 28], text: '55人まで。強豪がそろうが、全国大会につながる。' },
};
// アンサンブルコンテスト:少人数のチーム
export const TEAMS = [
  { id: 'mix3', name: '管楽三重奏', need: { f: 1, c: 1, s: 1 } }, { id: 'cl3', name: 'クラリネット三重奏', need: { c: 3 } }, { id: 'fl3', name: 'フルート三重奏', need: { f: 3 } }, { id: 'sax4', name: 'サックス四重奏', need: { s: 4 } },
  { id: 'wood5', name: '木管五重奏', need: { f: 1, c: 2, s: 1, h: 1 } }, { id: 'brass5', name: '金管五重奏', need: { t: 2, h: 1, b: 1, u: 1 } }, { id: 'perc4', name: '打楽器四重奏', need: { p: 4 } }, { id: 'brass8', name: '金管八重奏', need: { t: 3, h: 1, b: 3, u: 1 } },
];
export const ENS = [{ w: at(1, 2), name: 'アンサンブル県大会', mean: 48, sd: 7, pass: 3 }, { w: at(2, 3), name: 'アンサンブル支部大会', mean: 72, sd: 6, pass: 2 }, { w: at(3, 2), name: 'アンサンブル全国大会', mean: 81, sd: 4, pass: 0 }];
export const GEAR = { f: 120000, c: 120000, s: 180000, h: 250000, t: 150000, b: 150000, u: 350000, p: 400000 };
export const GEARS = ['古い楽器', '整備した中古', '新しい楽器', '最高級の楽器'], GEARX = [0, .5, 1, 1.8];
export const CAMPS = [null, { name: '学校に泊まる合宿', yen: 2000, k: .6, text: '体育館で寝泊まりする手作りの合宿。' }, { name: '高原の合宿所', yen: 6000, k: 1, text: '涼しい高原で、朝から晩まで音楽づけ。' }];
export const HALLS = [[300, 80000], [600, 150000], [1000, 300000]];
