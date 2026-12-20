// Expand the codes on the strip without assigning presumed clinical effects.
function identify(text){
  const code=text.replace(/^(Start|End) · /,'').split(' ')[0];
  const pairs={
    Ala:['Alanine','Alanina'],Arg:['Arginine','Arginina'],Asn:['Asparagine','Asparagina'],Asp:['Aspartate','Aspartato'],
    Cys:['Cysteine','Cisteína'],Gln:['Glutamine','Glutamina'],Glu:['Glutamate','Glutamato'],Gly:['Glycine','Glicina'],
    His:['Histidine','Histidina'],Ile:['Isoleucine','Isoleucina'],Leu:['Leucine','Leucina'],Lys:['Lysine','Lisina'],
    Met:['Methionine','Metionina'],Phe:['Phenylalanine','Fenilalanina'],Pro:['Proline','Prolina'],Ser:['Serine','Serina'],
    Thr:['Threonine','Treonina'],Trp:['Tryptophan','Triptófano'],Tyr:['Tyrosine','Tirosina'],Val:['Valine','Valina'],
    Aib:['Aminoisobutyric acid','Ácido aminoisobutírico'],'D-Phe':['D-phenylalanine','D-fenilalanina'],
    'D-Ala':['D-alanine','D-alanina'],'D-2-Nal':['D-2-naphthylalanine','D-2-naftilalanina'],
    '2ML':['Modified residue · PDB 2ML','Residuo modificado · PDB 2ML']
  };
  return Object.hasOwn(pairs,code)?t(...pairs[code]):'';
}
