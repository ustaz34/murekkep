// Üretildi: uret/uret.py (elle düzenlemeyin). Kaynaklar: OKU.md
// Harita: her göze bir harf. Kara: yükseklik basamağı; kıyı suyu: karaya uzaklık (1/8 göze).
// Kuzey yukarıda; Galata Kulesi x=18. sütun, y=16. satır dolayında.
export const ALFABE = ' .,\'`:;~-_^!i1l|/)rtjvcxsunzoea2wk5S6hbdpqm8';
export const SÜTUN = '~hG91-+**)))(((((((((\'\'())*)(((())*++-////5G~';
export const DİZEK = '~h=-----++)(((((((\'(((((()***+-/37;C[~';
export const HARİTA = [
  '5/z1jojcszonzkkaawSSS666w5esj|/tjs2w5an_`;.ae5',
  'kha1oecrn2zuxilvewwwwa2ercz2tjakw2wnn/jsat\'`|6',
  '5w52^vc!/csuzusccrri^vsz2a2w22onucv)ii_i`-zvkw',
  'wkeznn/tl!-_irnzs)_--_i|)rekwkw2ww2wwwwu:,ntkk',
  '255xzna/__-jonj^-|tn2eouxxzx2wk5kkk52w-:_)i_1h',
  'nawzccws^-----tz2w22w22wkwwwkkkwwxsk2r,`vks|Sd',
  'zs2wwwzn!--)nneezvrs2wkwecjjowozul|or. .twwlwd',
  'czoea|)`-/txe2eu)jne2w22wavlvnaou1!t^:~-/revo6',
  'ssse21_`-ixjcnxtljcxezuouocivjutt/_-; ~-iuwokS',
  'ncx2oji-:.!!jxt1!)/ucruutj)!ill!-.`~ ;-)ej2a2S',
  'wxxoojl-.:-lrsv!!il/lvssji|_--.\':   :^^cSeww56',
  'wjnxnc)i^\':-1/)!__il)unnt^-\';~     `_/!u55Sk5k',
  'w)oxunv//_:---11_ijxnzusr,;       `!|z)/whhS52',
  'w/ocusxx)^,:`,._-!jxjssl-~       ,!x)auj2hbSkk',
  '2/nxncvx//!.` :.-lsr|ctl~       \'1cnjzoe2hd5k5',
  'e/xxntjcjvti.:~,-|v/!^,~      ::1rtxo2e22dd655',
  'o)ttnj)vxsv|^-;`-i)^-`       .--_i)uawawwdbS55',
  'ej)/sc|tcxc/i-`;.-^_`       `!i^_)vu222wSh6S55',
  'ajr)vc||)jct|^-:;\'\':        `!/1_1/ca22w56S5k5',
  'aj))tc|11rvv/^!_`:~~        :_//iirxeea2Sh5kkS',
  'aj)/rvr1i|tt|l)|^--\'...\'    ;,|t)/juune26d5wwS',
  'at)/)vv)ii|//)vtli!_-!!\'~    \'icvjxsvxn2kbSw2S',
  'or))|tvt|!!1)rcc)//ii)1-~    `^vvvxtrjvaeSS2z6',
  'or/rl)jj)1^!|rjjtjt|||^.     :-/rtv||rjenwkoxh',
  'o)1t1/ttr|^^il)rjjt//i-\'     ~-l|))11lcuje2ujS',
  'z/!ji|))|_--__^ii1/|1-.      ~`^i/l!l1xvtuzx)S',
  'u/^t^||i_-......--^!_,        ;-_|i_!|c/)cuvcS',
  's/^r^|!-\';     ;`\',,\'         ~:-1^-!)t1lrxjx5',
  's/!)_1,~                       ~;---i)l-^)r)x5',
  'xl1/-!\'                         ~;-11_-i!_i/t5',
  'c^i|-.                          ~--!--_ir|!!j5',
  'j_-!\'                           \'-i1--1/|t|jtS',
  't---:                           :_l1--1)rjrjx6',
  '|--:                            :,,`;-!|/ttvsq',
  '^-,                                 ;-^!1l/jx8',
  '.-,                                `----^!|rsm',
  ',\'                                 ;~;~;`:-_^8',
  '                                        ~~~;\'u',
  '                                       `^;  :,',
];
export const YAPILAR = 'C#KhJaGC$QfD.FC%S4ExBC&H_I;FC\'LFG-IC(E7LtFC)EzQ*FC*dlQ5IC+hALHIC,M~KWIC,S[PyKC,MUP,IC,X*TJIC,`>ZbIC,bIOtIC,NoF2IC,OMCfFC,>mR_IC,OMBTCC,HaLtFC-b`PaIC-VLS9IC-NqOaIC-d)O.IC-JCKeIC-LJI9IC-OpH:IC-CrH:IC-P2EkIK#PPPP#K$_BMf#K%TcHG#K&Q(DT#K\'O+F,#K*UAG6#K*UAGE#K*UAGT#K*UAGd#K*UAGs#K*UAH&#K*UAH5#G%HmJ&CK(TWGl#K(TpGl#K)VTFr#K)STJz#G#R?L}5G#OpM5bG#TaN4-G$YVKUUG$[iQs+G#KUR0IG$XgA`2D#c;LF#';
export const CAMİLER = 'XXA@A&QVp&[%RNADE2`cd&Z%bZIFH&#2`$##IH7782K&Z%##EG77N&I&W$##WO;;<$K&U$##TI112#K&S$##9;/010#&G$##<</34$=&I$##=9,-.##$E$##31))*##%=$##';
export const KULELER = ['G\'#F7&EA>DS&HV\'HY$CY#CbgIb(Id$&u(#y*', 'x+#f0(W0#U5V;5#9A>=B\'=D$3D#3H%8H(%Q(#V*', '5+#4E&1E#1M$7M($[(#`*', '--#-0&(1#&E&#H(', '3+#/3&)3#)O\'+Q&', '0)#0=&2>\'2@$$K(#N*', '?)#?6&K7(;:&1:#1<%%B\'#E*', '3\'#33&13#(;\'(=&#?('];
export const ŞEKİLLER = ['b#AGAdb#LGL^b#5I5Yb#SI_Oc$8GA`IGc$FGL[^Oc$0K5W:G\'$9]I]HZ:Z\'$7RKRJP8P\'$FXRXQVGV\'$EOSORMFM\'$0S:S9Q1Q)$-H0B4ANARCUH\'G,O6M7G-H\'GJJVKUHKG\'(/CRCNA4Ac#-H7ESEb%7FQF&*Ad:cAa&*L^F]L[&*5Y/X5W&*,U%S,Qb#,O,Ub%+@U@b%0>W>b$-<M<', '\')+DWDSA/A\'#,DWDVC-C\'G&I/F/D*Db#VD_Eb#BDBWb#ODOR&D5^KE4G&DEUVEEF&*B_9^B[b#2C/@b#5C2@b#8C5@b#;C8@b#>C;@b#AC>@b#DCA@b#GCD@b#JCG@b#MCJ@b#PCM@b%-?S?b$3=W=', '\'$#Y`Y`-#-\'H$U_U_N$N\'I\'K[KY-)-', 'b#3D6Bb#ODLBE*5CMCIA9AD*;G=C9Cb#;I<Ib#;D?@D*AGCC?Cb#AIBIb#ADE@D*GGICECb#GIHIb#GDK@b%8?L?b$6=G=', ')*>MDMCIFA<A?I\'#@PBPBM@M)#?TCTDRCP?P>Rb#>M:Rb#DMHR', ')#>MDMCIFA<A?I\'#@PBPBM@M)#?TCTDRCP?P>Rb#>M:Rb#DMHR', 'E*A`B`BAAA((B`R^LZRWBU', '.IA~EpG`GOEEBA@A=E;O;`=p', 'E*@IBIBA@A3#AjGhJcI^OZQSNLHIAH:I4L1S3Z9^8c;hc#<UAXEVHNE`I^OYPSMLGJEU', 'g#-A6I>CAADCLIUA', '\'*BmHmI|C|\'*:m@m?|9|\'D;O@O;o/o\'EBOGORpGp\'#?ODOIs;s\'E8:J:GL;Lb#::FKb#9:EKb#H:<Kb#I:=K\'*;KGKGP;P', '\'I=JEJEA=A\'H>7D7F=<=+#=;E;I>IBFE<E9B9>b#:BF<b#<EI?', '0##Y)P/J5E;BAAGBMESJYP`Y`~#~0@#s)g/_5W;SARGSMWS_Yg`s`~#~b#(R#sb#-L)gb#2G/_b#7D5Wb#<B;Sb#AAARb#FBGSb#KDMWb#PGS_b#ULYgb#ZR`sk##|)u/o5k;iAhGiMkSoYu`|k##})v/p5l;jAiGjMlSpYv`}b#)h)ub#5X5kb#ASAhb#MXMkb#YhYu', '(E,T$X&h$z,vD*,n(r,vM#AA<A7C2E-H(L(r-n2k7i<gAgf#(L-H2E7C<AAAf#(N-J2G7E<CACf#(p-l2i7g<eAef#(r-n2k7i<gAgb#(L(r(EVT_X]h_zVvD*VnZrVvM#AAFAKCPEUHZLZrUnPkKiFgAgf#ZLUHPEKCFAAAf#ZNUJPGKEFCACf#ZpUlPiKgFeAef#ZrUnPkKiFgAgb#ZLZr', 'I*AASAODOoSrArEoEDE#GEIEInGnI*YAlAhDholrYr^o^DE#`EbEbn`nE*JXcXc[J[', 'I*AASAODOoSrArEoEDE#GEIEInGnE*JAbAbDJDD*bAZCbLE*JW[W[ZJZD*[PTY[cE*JndndqJqD*dg]pdr', 'E*]AiAOrCrE#bEcELnKnE*dADADDdDD*DAKCDLE*GnhnhqGqD*hgaphr', 'E*TAXAJrFrE*PA]Akr_rE#TEUEbnanE*La`a`dLdE*BoNoNrBrE*ZomomrZr', 'I*AASAODOoSrArEoEDE#GEIEInGnH*JAYBbFeNbVY[J]G#ODUEZIZSUXOYE*O[[[jr^rE*]omomr]r', 'I*AASAODOoSrArEoEDE#GEIEInGnE*JAbAbDJDD*bAZCbLE*JW[W[ZJZD*[PTY[c', 'I*BANAJDJoNrBrFoFDI*aAmAiDiomrareoeDE*CAOAlr`rE#HEIEcnbn'];
export const SURLAR = 'EBT)F7S4GTR5IRP`IxOVJmN(L.L]MjKfO[KEQOK.SMJvTLK/UAK<UvK+VBJLVVIKVjHSVeGdVVFqV>F-U|E\'UPDCTJCASRBRRrB9QdB0OuB4MwBXL1CCJfCG##PPS/P2S*PZRqQ#R?Q,Q`PXP~P`PZP[PFPFOlP2O3P`NZPsMrPpMfPPM`P2N*Oa##PP';
export const SICAK = 'R|R+/1UAGd02NbJV//X]Ta--d=Po//';
export const UFUK = '+#,&-(.\'/$0#1#2\'3&4\'5#0#2*4+6/80:4<7>9?8A4C3E/H,K+O(S\'W#';
export const SEMTLER = 'TuHS?$,iGFtP#,LTHc/$*PAOk?,$OzG1P,%JLH:S,%F(KUZ,%A`F(`)\'BiR0P+&H:Nq=,$UKR?=)\'XgUK<(\'`(ZF;)\'h%]r5\'(cvOaB+&c]L,B*&h%L_A)\'lIWw9\'(i.;)<\'\'R0UKK$\'';
