// Les deux silhouettes partagent les mêmes repères pour les animations.
const fox = [
  '    ##          ##',
  '   #oo#        #oo#',
  '   #oyo##    ##oyo#',
  '   #oyooo####oooyo#',
  '   #oooooooooooooo#',
  '  #oooooyoooooyoooo#',
  '  #oooyyyyyyyyyyyyo#',
  '  #ooyyy##yyyyyy##y#',
  '  #ooyyy##yyyyyy##y#',
  '  #oyppy##yyyyyy##y#',
  '  #oyppyyyy#y#yyppy#',
  '   #yyyyyyyy#yyyyy#',
  '    ##yyyyyyyyyy##',
  '  ##  #rrrrrrrr#',
  ' #yy##orroooyyoo#',
  '#yyyyoor#ooyyyyo#',
  '#yooooor#ooyyyyo#',
  ' #ooocc#cooyyyoc#',
  '  #####cccooocc#',
  '      #cc#   #cc#',
  '       ##     ##',
]
const rabbit = [
  '      ##    ##',
  '     #bb#  #bb#',
  '     #bl#  #lb#',
  '    #bll#  #llb#',
  '    #bll#  #llb#',
  '    #bbb####bbb#',
  '   #bbbbbbbbbbbb#',
  '  #bbbbbbbbbbbbbb#',
  ' #bbbbbyyyyyyybbbb#',
  ' #bbbyyyyyyyyyyybb#',
  ' #byy##yyyyyy##yyb#',
  ' #byy##yyyyyy##yyb#',
  ' #ypy##yyyyyy##ypy#',
  ' #yppyyy#yy#yyyppy#',
  '  #yyyyyy##yyyyyy#',
  '   ##yyyyyyyyyy##',
  '    #tttttttttt#',
  '   #bbbyyyyybbtt##',
  '   #bbbyyyyyb#b#tt#',
  '   #dbyyyyyybbd###',
  '   #ddbyyyybbdd#',
  '    ##ddbbbdd##',
  '    #dd#   #dd#',
  '     ##     ##',
]
const colors: Record<string, string> = {
  '#': '#30224c',
  o: '#ff9756',
  c: '#c85a42',
  y: '#fff3d4',
  r: '#f03b66',
  p: '#ff8596',
  b: '#ab9aff',
  l: '#f29bbb',
  d: '#7860d5',
  t: '#2acbbb',
}
export function sprite(i: number) {
  const rows = i ? rabbit : fox
  const canvas = document.createElement('canvas')
  canvas.width = 22
  canvas.height = 25
  const c = canvas.getContext('2d')!
  rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (colors[ch]) {
        c.fillStyle = colors[ch]
        c.fillRect(x + 1, y + 25 - rows.length, 1, 1)
      }
    }),
  )
  return canvas.toDataURL()
}
export const art = [sprite(0), sprite(1)]
