import json,numpy as np,onnx,glob
from onnx import helper as h,TensorProto as T,numpy_helper as nh
D='node_modules/@upscalerjs/esrgan-thick/models/x4/'
m=json.load(open(D+'model.json')); W={}
for g in m['weightsManifest']:
    buf=b''.join(open(D+p,'rb').read() for p in g['paths']); o=0
    for w in g['weights']:
        q=w.get('quantization'); n=int(np.prod(w['shape'])) if w['shape'] else 1
        dt=np.dtype(q['dtype'] if q else w['dtype']); a=np.frombuffer(buf,dt,n,o).reshape(w['shape']); o+=n*dt.itemsize
        if q and 'scale' in q: a=a.astype(np.float32)*q['scale']+q['min']
        W[w['name']]=a.astype(np.float32)
cfg=m['modelTopology']['model_config']['config']; nodes=[];init=[];out={}
for l in cfg['layers']:
    c=l['class_name'];n=l['name'] if 'name' in l else l['config']['name'];k=l['config']
    inb=[x[0] for x in l['inbound_nodes'][0]] if l['inbound_nodes'] else []
    if c=='InputLayer': out[n]='x';continue
    i=[out[x] for x in inb];o=n.replace('/','_')
    if c=='Conv2D':
        w=[v for kk,v in W.items() if kk.split('/')[-2]==n and 'kernel' in kk][0]; b=[v for kk,v in W.items() if kk.split('/')[-2]==n and 'bias' in kk][0]
        init+= [nh.from_array(w.transpose(3,2,0,1),o+'w'),nh.from_array(b,o+'b')]
        nodes.append(h.make_node('Conv',[i[0],o+'w',o+'b'],[o+'c' if k['activation']!='linear' else o],auto_pad='SAME_UPPER'))
        if k['activation']!='linear': assert k['activation']=='relu',k['activation']; nodes.append(h.make_node('Relu',[o+'c'],[o]))
    elif c=='Activation': assert k['activation']=='relu',k; nodes.append(h.make_node('Relu',i,[o]))
    elif c=='Concatenate': nodes.append(h.make_node('Concat',i,[o],axis=1))
    elif c=='Add': 
        nodes.append(h.make_node('Add',i[:2],[o]))
    elif c=='MultiplyBeta': init.append(nh.from_array(np.float32(k.get('beta',.2)),o+'k')); nodes.append(h.make_node('Mul',[i[0],o+'k'],[o]))
    elif c=='PixelShuffle4x': nodes.append(h.make_node('DepthToSpace',i,[o],blocksize=4,mode='DCR'))
    out[n]=o; last=o
g=h.make_graph(nodes,'g',[h.make_tensor_value_info('x',T.FLOAT,[1,3,None,None])],[h.make_tensor_value_info(last,T.FLOAT,None)],init)
mo=h.make_model(g,opset_imports=[h.make_opsetid('',13)]); mo.ir_version=9; onnx.save(mo,'esr.onnx'); print('ok',[k for k in m['modelTopology']['model_config']['config']['layers'] if k['class_name']=='MultiplyBeta'][0]['config'])
