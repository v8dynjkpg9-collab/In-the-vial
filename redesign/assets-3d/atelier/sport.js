// The scope is intentionally limited to the 2026 list. See SPORTS-STATUS.md.
function sports(k){
  const base='https://www.wada-ama.org/sites/default/files/2025-09/';
  const list=base+'2026list_en_final_clean_september_2025.pdf#page=';
  const named={ipa:'S2.2.4',cjc:'S2.2.4',tb5:'S2.3',bpc:'S0'};
  let text,link;
  if(named[k]){
    text=t('Prohibited at all times','Prohibido en todo momento')+' · '+named[k];
    link=external(list+(k==='bpc'?4:8),t('WADA','AMA (WADA)'));
  }else if(k==='sema'){
    text=t('Not prohibited. WADA\'s monitoring programme tracks its use in and out of competition, which is not a ban.','No está prohibida. El programa de seguimiento de la AMA vigila su uso dentro y fuera de competición, lo que no implica prohibición.');
    link=external(base+'2026_list_monitoring_program_en_final_clean_september_2025.pdf',t('WADA §6','AMA (WADA) §6'));
  }else if(k==='nad'){
    text=t('Substance status under review. The IV method rule covers totals over 100 mL in 12 hours, with exceptions for legitimate hospital care, surgery and clinical diagnostic investigations.','Sustancia en revisión. La regla intravenosa abarca más de 100 mL en 12 horas, con excepciones para tratamiento hospitalario legítimo, cirugía y pruebas diagnósticas clínicas.');
    link=external(list+13,t('WADA M2.2','AMA (WADA) M2.2'));
  }else{
    const body=t('not named on the List, but S0 covers substances no regulator has approved for human use, so on a plain reading it is prohibited at all times. Not listed does not mean permitted. Ask your anti-doping authority.','no figura por nombre en la Lista, pero S0 abarca sustancias sin aprobación de ninguna autoridad sanitaria para uso humano, así que en una lectura directa está prohibida en todo momento. No figurar no significa estar permitida. Consulta a tu autoridad antidopaje.');
    text=k==='ghkcu'?t('Injectable use: ','Uso inyectable: ')+body:body[0].toUpperCase()+body.slice(1);
    link=external(list+4,t('WADA S0','AMA (WADA) S0'));
    if(k==='reta')link+=' · '+external('https://www.sportintegrity.gov.au/what-we-do/anti-doping/substance-education/retatrutide','Sport Integrity Australia');
  }
  return '<div class="proof sport"><div class="eyebrow">'+t('Anti-doping','Antidopaje')+' · 2026</div><div>'+text+' · '+link+'</div></div>';
}
