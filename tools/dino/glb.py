import json,struct,numpy as np
def load(f):
    b=open(f,'rb').read();n=struct.unpack('<I',b[12:16])[0];J=json.loads(b[20:20+n]);B=b[20+n+8:]
    def acc(i):
        a=J['accessors'][i];v=J['bufferViews'][a['bufferView']];t={5123:'<u2',5125:'<u4',5126:'<f4',5121:'u1'}[a['componentType']];c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);return np.frombuffer(B,t,a['count']*c,o).reshape(-1,c)
    return J,acc
if __name__=='__main__':
    import sys
    for f in ['de8df2ce-spino','c904beb9-torikera','fa7ed07e-torikera']:
        J,acc=load(f'/mnt/user-data/uploads/{f}.glb');print(f,J.get('extensionsUsed'),len(J['meshes']),J['nodes'][:3],len(J.get('images',[])))
        for m in J['meshes']:
            for p in m['primitives']: print(p.keys(),p['attributes']);V=acc(p['attributes']['POSITION']);T=acc(p['indices']);print(len(V),len(T)//3,V.min(0),V.max(0))
