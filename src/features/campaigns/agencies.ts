/** Agences de service. ATTENTION : codes provisoires, à remplacer par les vrais codes commune Wat.erp (CodesCommunes). */
export const AGENCIES: { code: string; name: string }[] = [
  ['29001', 'GUELMIM'], ['29002', 'LAKSABI'], ['29003', 'FASK'], ['29004', 'BOUIZAKARNE'], ['29005', 'TAGANTE'], ['29006', 'TAGHJIJT'],
  ['29007', 'IFRANE A. ATLAS'], ['29008', 'TIMOULAY'], ['29009', 'LAKHSSASS'], ['29010', 'SIDI IFNI'], ['29011', 'SUCCUR MIRLEFT'],
  ['29012', 'MIRLEFT'], ['29013', 'TANTAN'], ['29014', 'EL OUATIA'], ['29015', 'EL OUATIA 2'], ['29016', 'ASSA'], ['29017', 'ZAG'],
].map(([code, name]) => ({ code, name }))
export const agencyName = (code: string) => AGENCIES.find(a => a.code === code)?.name ?? code
