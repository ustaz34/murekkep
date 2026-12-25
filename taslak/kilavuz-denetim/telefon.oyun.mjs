export default async ({ s, bekle, çek, dok, dokun, cek_ }) => {
  await dokun(180, 400); await bekle(2500); await çek('2');              // kapaktan içindekilere
  await dokun(150, 104 + 8 * 34 + 17); await bekle(3500); await çek('3'); // kılavuz
  await cek_(300, 300, 160, 290, 250); await çek('4');                   // yaprağı yarıya kadar çek
  await cek_(160, 290, 60, 280, 200); await dok('touchEnd'); await bekle(1500); await çek('5');
  await dokun(100, 142); await bekle(1200); await çek('6');              // ilk program
  await dokun(40, 10); await bekle(1200); await çek('7');
};
