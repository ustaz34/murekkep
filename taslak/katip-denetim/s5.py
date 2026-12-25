S = [
('esc: kuyruk sıfır', '''        eğer değil yanıt: dön
''', '''        eğer değil yanıt: Kuyruk_n = 0; dön
'''),
('esc: koşul', '''Kuyruk{n} > 9 ve Kuyruk{n} != 127: n += 1''', '''(Kuyruk{n} > 27 veya Kuyruk{n} == 10) ve Kuyruk{n} != 127: n += 1'''),
('esc: sınır 27 ve 10', '''        döngü n < Kuyruk_n ve Kuyruk{n} > 9 ve Kuyruk{n} != 127: n += 1
''', '''        döngü n < Kuyruk_n ve Kuyruk{n} > 9 ve Kuyruk{n} % 100 != 27: n += 1
'''),
('resim', '''döngü kare() ve değil Dokundu ve değil Tuş: geç''', '''döngü kare() ve değil Dokundu ve değil Tuş: Dokunuş = 0'''),
]
