import { useEffect, useRef, type DragEvent } from 'react';
import { Graph, Selection, History, Clipboard, Keyboard, Snapline, Export, Transform, type Cell } from '@antv/x6';
import './diagram.css';

export function DiagramCanvas({ setup, label, validateConnection, onPaletteDrop }: {
  setup: (graph: Graph) => void; label: string;
  validateConnection: (source: Cell, target: Cell, sourcePort: string, targetPort: string) => boolean;
  onPaletteDrop?: (graph: Graph, kind: string, x: number, y: number) => void;
}) {
  const container = useRef<HTMLDivElement>(null), graphRef = useRef<Graph|null>(null), validation = useRef(validateConnection), initialize = useRef(setup);
  validation.current = validateConnection; initialize.current = setup;
  useEffect(() => {
    if (!container.current) return;
    const graph = new Graph({ container: container.current, autoResize: true, grid: { size: 10, visible: true }, interacting: cellView => ({nodeMovable:cellView.cell.getData()?.kind !== 'field'}), panning: {enabled:true,eventTypes:['rightMouseDown','mouseWheel']}, mousewheel: { enabled: true, modifiers: 'ctrl', minScale:0.3, maxScale:2.5 }, connecting: {
      allowBlank:false, allowLoop:false, allowNode:false, allowEdge:false, allowMulti:'withPort', snap:{radius:20},
      validateConnection({sourceCell,targetCell,sourcePort,targetPort}) { return !!sourceCell && !!targetCell && !!sourcePort && !!targetPort && sourceCell !== targetCell && validation.current(sourceCell,targetCell,sourcePort,targetPort); },
      createEdge() { return this.createEdge({ attrs: { line: { stroke:'var(--ui-primary)', strokeWidth:2, targetMarker:'classic' } }, router:{name:'manhattan'}, connector:{name:'rounded'} }); },
    } });
    graph.use(new Selection({enabled:true,multiple:true,rubberband:true,showNodeSelectionBox:true}));
    graph.use(new Transform({resizing:{enabled:(node)=>node.getData()?.kind==='step',minWidth:80,maxWidth:600,minHeight:40,maxHeight:400},rotating:{enabled:(node)=>node.getData()?.kind==='step'}}));
    graph.use(new History({enabled:true})); graph.use(new Clipboard({enabled:true})); graph.use(new Keyboard({enabled:true,global:false})); graph.use(new Snapline({enabled:true})); graph.use(new Export());
    graphRef.current=graph; initialize.current(graph);
    return () => {graphRef.current=null;graph.dispose();};
  }, []);
  const drop=(e:DragEvent<HTMLDivElement>)=>{e.preventDefault();const g=graphRef.current,kind=e.dataTransfer.getData('application/x-horey-diagram');if(g && kind){const point=g.clientToLocal(e.clientX,e.clientY);onPaletteDrop?.(g,kind,point.x,point.y)}};
  return <div className="diagram-canvas" ref={container} role="region" aria-label={label} tabIndex={0} onDragOver={e=>e.preventDefault()} onDrop={drop} />;
}
