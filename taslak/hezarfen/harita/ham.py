import sys; sys.dont_write_bytecode = True
import numpy as np, uret
su, Z = uret.ham('/tmp/claude-0/s/919849602988/scratchpad/istanbul/srtm')
np.save('su.npy', su); np.save('Z.npy', Z.astype(np.float32)); print(su.shape, Z.min(), Z.max())
