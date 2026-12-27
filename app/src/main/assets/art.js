const paths={
 info:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M12 11V17M12 7V7.2',
 document:'M5 2H14L19 7V22H5ZM14 2V7H19M9 12H15M9 16H13',
 minus:'M5 12H19',
 trash:'M3 6H21M9 6V3H15V6M5 6L6 21H18L19 6M10 10V17M14 10V17',
 clipboard:'M9 5H5V21H19V5H15M9 3H15V7H9ZM9 12H15M9 16H13',
home:'M3 10 12 3 21 10V20H15V14H9V20H3Z',
book:'M12 6Q7 3 2 5V20Q7 18 12 21Q17 18 22 20V5Q17 3 12 6V21',
stack:'M2 7 12 2 22 7 12 12Z M2 12 12 17 22 12 M2 17 12 22 22 17',
stats:'M4 20V12M12 20V4M20 20V9',
calendar:'M4 5H20Q21 5 21 7V20Q21 21 20 21H4Q3 21 3 20V7Q3 5 4 5M3 10H21M8 3V7M16 3V7M8 15H9M14 15H15',
star:'M12 2 15 9 22 9 17 14 18 21 12 17 6 21 7 14 2 9 9 9Z',
undo:'M9 4 3 10 9 16M3 10H14C19 10 21 13 21 19',
feedback:'M5 4H19Q21 4 21 6V15Q21 17 19 17H10L4 21V17Q3 17 3 15V6Q3 4 5 4ZM8 9H16M8 13H13',
external:'M14 4H20V10M20 4 10 14M10 5H5Q4 5 4 6V19Q4 20 5 20H18Q19 20 19 19V14',
plus:'M5 12H19M12 5V19',back:'M19 12H4M11 5 4 12 11 19',go:'M5 12H20M13 5 20 12 13 19',right:'M9 6 15 12 9 18',
sound:'M3 9H7L13 4V20L7 15H3ZM17 9Q20 12 17 15M20 5Q26 12 20 19',
edit:'M3 21 8 20 21 7 17 3 4 16ZM14 6 18 10',
search:'M18 10A8 8 0 1 1 2 10A8 8 0 0 1 18 10M16 16 22 22',
tune:'M3 7H7M11 7H21M3 17H13M17 17H21M11 7A2 2 0 1 1 7 7A2 2 0 1 1 11 7M17 17A2 2 0 1 1 13 17A2 2 0 1 1 17 17',
check:'M4 12 10 18 21 6',close:'M6 6 18 18M6 18 18 6',
cards:'M8 4H21V20H8ZM4 6 1 17 5 18M12 10H17M12 14H15',
play:'M6 3 21 12 6 21Z',pause:'M7 4V20M17 4V20',
fire:'M12 22C1 21 3 11 8 8Q7 12 10 12Q15 9 12 2C23 8 24 20 12 22Z',
globe:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M2 12H22M12 2Q3 12 12 22Q21 12 12 2',
pencil:'M4 20H20M6 16 9 16 20 5 17 2 6 13Z',list:'M9 5H21M9 12H21M9 19H21M3 5H4M3 12H4M3 19H4',
heart:'M12 21C-8 9 6 -2 12 7C18 -2 32 9 12 21Z',bolt:'M14 2 4 14H11L10 22 20 9H13Z',
coffee:'M3 7H17V13Q17 19 10 19Q3 19 3 13ZM17 9Q25 8 20 14H17M7 2V4M12 2V4',
plane:'M2 14 10 10V4Q12 -1 14 4V10L22 14V16L14 14V19L17 21V22L12 21L7 22V21L10 19V14L2 16Z',
paw:'M5 18Q4 15 9 11Q12 8 15 11Q20 15 19 18Q18 22 12 20Q6 22 5 18 M5 10A2 2.5 0 1 1 1 10A2 2.5 0 1 1 5 10M11 5A2 3 0 1 1 7 5A2 3 0 1 1 11 5M17 5A2 3 0 1 1 13 5A2 3 0 1 1 17 5M23 10A2 2.5 0 1 1 19 10A2 2.5 0 1 1 23 10'
}
function icon(name,size=22,fill=false){return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill||name==='paw'?'currentColor':'none'}" stroke="currentColor" stroke-width="${name==='paw'?.6:2}" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`}
// Original vector mascot for the dashboard
function puppy(){return `<svg class="pup" viewBox="0 0 195 183" aria-label="Milo, a puppy wearing a pink bandana" role="img">
<g fill="var(--yellow)"><path d="M37 18q0 11 10 12-10 1-10 12-2-11-11-12 10-1 11-12M163 77q0 9 8 10-8 1-8 10-2-9-9-10 8-1 9-10"/></g>
<path fill="var(--pink)" d="M146 36C118 23 137 10 144 20C153 3 170 21 146 36"/>
<ellipse cx="104" cy="168" rx="76" ry="9" fill="var(--navy)" opacity=".16"/>
<g stroke="var(--navy)" stroke-width="3.3" stroke-linejoin="round" stroke-linecap="round">
<path fill="var(--blue)" d="M130 142Q155 144 162 122C168 106 187 118 180 137Q172 158 137 156Z"/>
<path fill="var(--smoke)" d="M159 128Q166 101 179 119Q187 129 176 144Q177 134 165 136L168 130Z" stroke="none"/>
<path fill="var(--sky)" d="M68 104Q55 121 51 142C26 152 39 171 62 165H133C161 168 166 149 143 140Q139 118 126 100Z"/>
<path fill="var(--smoke)" d="M66 159Q64 116 93 115Q119 114 121 159" stroke="none"/>
<path fill="var(--pink)" d="M59 102Q85 118 131 98L136 111L99 139Q96 141 92 139L57 115Z"/>
<circle cx="97" cy="130" r="4" fill="var(--yellow)" stroke-width="2"/>
<path fill="var(--smoke)" d="M66 142Q50 143 50 158Q49 168 69 168Q86 169 82 155Q81 146 77 142M112 142Q97 167 119 168Q138 169 138 158Q138 145 125 143"/>
<path d="M60 166V160M69 167V161M116 167V161M126 167V160"/>
<g transform="rotate(-7 90 75)">
<path fill="var(--smoke)" d="M39 74Q40 31 84 26Q144 20 147 74C157 103 124 117 91 117Q27 116 39 74Z"/>
<path fill="var(--sky)" stroke="none" d="M43 69Q46 30 87 28Q131 22 143 64Q132 94 109 78C96 70 106 43 90 44C77 44 87 70 69 78Q51 86 43 69"/>
<path fill="var(--blue)" d="M57 37C38 28 14 58 16 79Q18 101 39 91Q52 84 58 52M125 37Q140 24 161 61C180 95 148 104 136 80Q129 65 127 52"/>
<g fill="var(--navy)" stroke="none"><ellipse cx="64" cy="72" rx="5.6" ry="7.5"/><ellipse cx="116" cy="72" rx="5.6" ry="7.5"/></g>
<g fill="var(--smoke)" stroke="none"><circle cx="65" cy="69" r="2"/><circle cx="117" cy="69" r="2"/></g>
<g fill="var(--pink)" opacity=".68" stroke="none"><ellipse cx="56" cy="85" rx="8" ry="4"/><ellipse cx="123" cy="85" rx="8" ry="4"/></g>
<path fill="var(--pink)" d="M81 93C80 111 99 111 99 93L90 89Z"/>
<path fill="var(--navy)" d="M84 83Q81 78 90 78T96 83Q90 90 84 83Z"/>
<path fill="var(--smoke)" d="M75 90Q78 99 90 89Q102 99 105 90M90 89V84"/></g></g></svg>`}
