// Original festive artwork for the portfolio’s fictional workspace.
export function mascotMarkup() {
  return '<img class="mascots" src="holiday-mascots.png" width="288" height="144" alt="" aria-hidden="true">';
}

export function lightMarkup(count = 31) {
  return '<div class="christmas-wire" aria-hidden="true">'+Array.from({length:count}, (_,i)=>'<i style="--bulb-delay:'+(-i*.57)+'s"></i>').join('')+'</div>';
}

export function winterMarkup({snow=false, tree=true, scarf=false} = {}) {
  return '<div class="winter-scene" aria-label="Winter decorations">'+
    (snow ? '<div class="snowfall" aria-hidden="true">'+Array.from({length:22},(_,i)=>'<i style="--x:'+((i*37)%100)+'%;--fall:'+(8+(i%7))+'s;--delay:'+(-(i*.71))+'s;--flake:'+(2+(i%4))+'px"></i>').join('')+'</div>' : '')+
    '<div class="snowdrifts" aria-hidden="true"></div>'+
    '<button type="button" class="tree-decor" title="Christmas tree lights" aria-label="Christmas tree lights" aria-pressed="'+tree+'" data-action="shell:tree">'+
      '<span class="pine pine-small" aria-hidden="true"><i></i><i></i><i></i></span><span class="pine" aria-hidden="true"><i></i><i></i><i></i><b class="tree-star">✦</b><b class="tree-ornaments"></b></span></button>'+
    '<button type="button" class="snowman '+(scarf?'blue-scarf':'')+'" title="Change snowman scarf" aria-label="Blue snowman scarf" aria-pressed="'+scarf+'" data-action="shell:scarf"><span aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span></button>'+
    '<button type="button" class="btn snow-toggle" aria-pressed="'+snow+'" data-action="shell:snow"><span aria-hidden="true">❄</span> Snowfall</button></div>';
}
