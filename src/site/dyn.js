  var DYN={
    menu:{
      open:{en:'Open menu',es:'Abrir menú'},
      close:{en:'Close menu',es:'Cerrar menú'}
    },
    sub:{
      sending:{en:'Sending…',es:'Enviando…'},
      done:{en:'Subscribed. You will only hear from this list when the tracker changes.',es:'Suscrito. Solo recibirás correos de esta lista cuando el seguimiento cambie.'},
      invalid:{en:'That does not look like an email address.',es:'Eso no parece una dirección de correo.'},
      failed:{en:'Could not subscribe just now. Please try again later.',es:'No se pudo completar la suscripción ahora. Inténtalo más tarde.'}
    },
    err:{en:'Enter values greater than zero in all three fields.',es:'Introduce valores mayores que cero en los tres campos.'},
    warn:{en:function(u){return 'This dose needs '+u+' units — more than a U-100 syringe (100 units / 1 mL) can hold in a single draw. Lower the dose, use a more concentrated reconstitution, or split it across draws.';},es:function(u){return 'Esta dosis necesita '+u+' unidades — más de lo que una jeringa U-100 (100 unidades / 1 mL) admite en una sola extracción. Baja la dosis, usa una reconstitución más concentrada o divídela en varias extracciones.';}},
    chromoDefault:{en:'<b>Three peaks resolved. One disclosed.</b> Tap a peak to inspect it, or reveal the two the headline number left out.',es:'<b>Tres picos resueltos. Uno declarado.</b> Toca un pico para inspeccionarlo, o revela los dos que el número destacado omitió.'},
    chromoReveal:{en:'<b>Two undisclosed peaks, now marked.</b> The 99.4% figure only ever described the tall one. Tap a marker to inspect each impurity.',es:'<b>Dos picos no declarados, ahora marcados.</b> La cifra de 99,4 % solo describía el más alto. Toca un marcador para inspeccionar cada impureza.'},
    revealBtn:{en:'Reveal what\'s under the number',es:'Revela lo que hay bajo el número'},
    revealed:{en:'Impurities revealed',es:'Impurezas reveladas'},
    peaks:{
      declared:{title:{en:'Declared peak',es:'Pico declarado'},note:{en:'This is the 99.4% the label reports — the main component. A real number, but only part of the story.',es:'Este es el 99,4 % que declara la etiqueta — el componente principal. Un número real, pero solo parte de la historia.'}},
      impA:{title:{en:'Impurity A',es:'Impureza A'},note:{en:'An undisclosed secondary peak. The headline purity number never mentioned it — but the instrument resolved it clearly.',es:'Un pico secundario no declarado. El número de pureza destacado nunca lo mencionó — pero el instrumento lo resolvió con claridad.'}},
      impB:{title:{en:'Impurity B',es:'Impureza B'},note:{en:'A second undisclosed impurity. Two peaks the purity figure quietly rolled past — this is what a single number hides.',es:'Una segunda impureza no declarada. Dos picos que la cifra de pureza pasó por alto en silencio — esto es lo que oculta un solo número.'}}
    },
    coa:{solid:{en:'Solid',es:'Sólido'},incomplete:{en:'Incomplete',es:'Incompleto'},weak:{en:'Weak',es:'Débil'}},
    flag:{clear:{en:'Clear',es:'Correcto'},caution:{en:'Caution',es:'Precaución'},high:{en:'High risk',es:'Riesgo alto'},walk:{en:'Walk away',es:'Aléjate'}},
    risk:{low:{en:'Low risk',es:'Riesgo bajo'},some:{en:'Some risk',es:'Algo de riesgo'},high:{en:'High risk',es:'Riesgo alto'},severe:{en:'Severe risk',es:'Riesgo grave'}}
  };
