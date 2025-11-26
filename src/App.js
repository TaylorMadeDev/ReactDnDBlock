import React, { useState, useRef, useCallback, useEffect } from 'react';
import './index.css';

function App() {
  const [blocks, setBlocks] = useState([
    { id: 0, x: 300, y: 50, color: 'var(--start-color)', text: '🚩 Start', type: 'start', connectedTo: null },
  ]);
  
  const [dragging, setDragging] = useState(null);  
  const [previewGap, setPreviewGap] = useState(null);
  const dragStateRef = useRef({ offset: { x: 0, y: 0 }, originalPositions: {}, connectedIds: [], isFromPalette: false });
  const containerRef = useRef(null);
  const paletteRef = useRef(null);
  const nextIdRef = useRef(1);
  const [hoverTrash, setHoverTrash] = useState(null); // 'palette' | 'workspace' | null
  const hoverTrashRef = useRef(null);

  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'bubbly');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [spaceSettings, setSpaceSettings] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('spaceThemeSettings')) || { glowColor: '#3a86ff', animations: true, intensity: 'calm' };
    } catch {
      return { glowColor: '#3a86ff', animations: true, intensity: 'calm' };
    }
  });

  const SNAP_DISTANCE = 30;
  const BLOCK_HEIGHT = 60;
  const BLOCK_WIDTH = 180;
  const TRASH_ZONE_WIDTH = 120;
  const TRASH_ZONE_HEIGHT = 80;

  // Library of available blocks
  const blockLibrary = [
    { color: 'var(--motion-color)', text: 'Move', type: 'action', inputs: [{ value: '10' }], suffix: 'steps', category: 'Motion' },
    { color: 'var(--motion-color)', text: 'Turn', type: 'action', inputs: [{ type: 'dropdown', value: 'right', options: ['right', 'left'] }, { value: '15' }], suffix: 'degrees', category: 'Motion' },
    { color: 'var(--motion-color)', text: 'Go to x:', type: 'action', inputs: [{ value: '0' }, { value: '0' }], suffix: 'y:', category: 'Motion' },
    { color: 'var(--looks-color)', text: 'Say', type: 'action', inputs: [{ value: 'Hello!' }], suffix: 'for 2 secs', category: 'Looks' },
    { color: 'var(--looks-color)', text: 'Think', type: 'action', inputs: [{ value: 'Hmm...' }], suffix: '', category: 'Looks' },
    { color: 'var(--looks-color)', text: 'Show', type: 'action', inputs: [], suffix: '', category: 'Looks' },
    { color: 'var(--looks-color)', text: 'Hide', type: 'action', inputs: [], suffix: '', category: 'Looks' },
    { color: 'var(--sound-color)', text: 'Play Sound', type: 'action', inputs: [{ value: 'pop' }], suffix: '', category: 'Sound' },
    { color: 'var(--events-color)', text: 'Wait', type: 'action', inputs: [{ value: '1' }], suffix: 'seconds', category: 'Events' },
    { color: 'var(--variables-color)', text: 'Set variable to', type: 'action', inputs: [{ value: '0' }], suffix: '', category: 'Variables' },
    { color: 'var(--variables-color)', text: 'Change variable by', type: 'action', inputs: [{ value: '1' }], suffix: '', category: 'Variables' },
    // Minecraft macros
    { color: 'var(--minecraft-color)', text: 'Mine', type: 'action', inputs: [{ type: 'dropdown', value: 'stone', options: ['stone','coal_ore','iron_ore','diamond_ore','log','sand'] }], category: 'Minecraft' },
    { color: 'var(--minecraft-color)', text: 'Go to XZ', type: 'action', inputs: [{ value: '0' }, { value: '0' }], category: 'Minecraft' },
    { color: 'var(--minecraft-color)', text: 'Place Block', type: 'action', inputs: [{ value: 'cobblestone' }], category: 'Minecraft' },
    { color: 'var(--minecraft-color)', text: 'Craft Item', type: 'action', inputs: [{ type: 'dropdown', value: 'torch', options: ['torch','planks','stick','crafting_table','stone_pickaxe','iron_pickaxe'] }], category: 'Minecraft' },
    { color: 'var(--minecraft-color)', text: 'Smelt Item', type: 'action', inputs: [{ value: 'iron_ore' }], category: 'Minecraft' },
    { color: 'var(--minecraft-color)', text: 'Equip Tool', type: 'action', inputs: [{ type: 'dropdown', value: 'stone_pickaxe', options: ['wooden_pickaxe','stone_pickaxe','iron_pickaxe','diamond_pickaxe','sword','axe'] }], category: 'Minecraft' },
    { color: 'var(--minecraft-color)', text: 'Attack Target', type: 'action', inputs: [{ type: 'dropdown', value: 'nearest', options: ['nearest','by_name'] }, { value: '' }], category: 'Minecraft' },
    { color: 'var(--minecraft-color)', text: 'Interact', type: 'action', inputs: [{ type: 'dropdown', value: 'crafting_table', options: ['crafting_table','furnace','chest','door'] }], category: 'Minecraft' },
    { color: 'var(--minecraft-color)', text: 'Chat', type: 'action', inputs: [{ value: 'Hello!' }], category: 'Minecraft' },
    { color: 'var(--minecraft-color)', text: 'Pathfind to XZ', type: 'action', inputs: [{ value: '0' }, { value: '0' }], category: 'Minecraft' },
    { color: 'var(--minecraft-color)', text: 'Follow Player', type: 'action', inputs: [{ value: 'PlayerName' }], category: 'Minecraft' },
    { color: 'var(--minecraft-color)', text: 'Build Line', type: 'action', inputs: [{ value: '10' }, { value: 'cobblestone' }], category: 'Minecraft' },
    { color: 'var(--minecraft-color)', text: 'Farm Crop', type: 'action', inputs: [{ type: 'dropdown', value: 'wheat', options: ['wheat','carrot','potato'] }, { value: '5' }], category: 'Minecraft' },
    { color: 'var(--minecraft-color)', text: 'Fish', type: 'action', inputs: [{ value: '10' }], category: 'Minecraft' },
    { color: 'var(--minecraft-color)', text: 'Eat', type: 'action', inputs: [{ value: 'bread' }], category: 'Minecraft' },
    { color: 'var(--minecraft-color)', text: 'Deposit to Chest', type: 'action', inputs: [{ value: 'cobblestone' }, { value: '32' }], category: 'Minecraft' },
    { color: 'var(--minecraft-color)', text: 'Withdraw from Chest', type: 'action', inputs: [{ value: 'cobblestone' }, { value: '16' }], category: 'Minecraft' },
    { color: 'var(--minecraft-color)', text: 'Open Chest', type: 'action', inputs: [{ value: '0' }, { value: '0' }], category: 'Minecraft' },
    { color: 'var(--minecraft-color)', text: 'Close Chest', type: 'action', inputs: [], category: 'Minecraft' },
    { color: 'var(--minecraft-color)', text: 'Drop Item', type: 'action', inputs: [{ value: 'cobblestone' }, { value: '1' }], category: 'Minecraft' },
    { color: 'var(--minecraft-color)', text: 'Pickup Item', type: 'action', inputs: [{ value: 'cobblestone' }], category: 'Minecraft' },
    { color: 'var(--minecraft-color)', text: 'Set Waypoint', type: 'action', inputs: [{ value: 'home' }, { value: '0' }, { value: '0' }], category: 'Minecraft' },
    { color: 'var(--minecraft-color)', text: 'Go to Waypoint', type: 'action', inputs: [{ value: 'home' }], category: 'Minecraft' },
    { color: 'var(--minecraft-color)', text: 'Patrol Waypoints', type: 'action', inputs: [{ value: 'home, mine, base' }], category: 'Minecraft' },
  ];

  const [categories] = useState(['All', 'Motion', 'Looks', 'Sound', 'Events', 'Variables', 'Minecraft']);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const fileInputRef = useRef(null);
  
  useEffect(() => {
    localStorage.setItem('theme', theme);
    document.body.classList.remove('theme-bubbly', 'theme-space');
    document.body.classList.add(`theme-${theme}`);
  }, [theme]);

  useEffect(() => {
    if (theme === 'space') {
      const play = spaceSettings.animations ? 'running' : 'paused';
      const speed = spaceSettings.intensity === 'lively' ? '3s' : '6s';
      document.body.style.setProperty('--block-anim-play', play);
      document.body.style.setProperty('--block-anim-speed', speed);
      document.body.style.setProperty('--block-glow-color', spaceSettings.glowColor);
    }
    localStorage.setItem('spaceThemeSettings', JSON.stringify(spaceSettings));
  }, [theme, spaceSettings]);

  // Get all blocks connected below a given block
  const getConnectedBlocks = useCallback((blockId) => {
    const connected = [];
    let currentId = blockId;
    
    while (currentId !== null) {
      const nextBlock = blocks.find(b => b.connectedTo === currentId);
      if (nextBlock) {
        connected.push(nextBlock.id);
        currentId = nextBlock.id;
      } else {
        break;
      }
    }
    
    return connected;
  }, [blocks]);

  const handleMouseDown = (e, block, isFromPalette = false) => {
    // Don't start dragging if clicking on an input
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') {
      return;
    }
    
    e.preventDefault();
    
    let blockToDrag = block;
    
    // If dragging from palette, create a new block
    if (isFromPalette) {
      const containerRect = containerRef.current.getBoundingClientRect();
      const newBlock = {
        ...block,
        id: nextIdRef.current++,
        x: e.clientX - containerRect.left - 90, // Center on cursor
        y: e.clientY - containerRect.top - 30,
        connectedTo: null
      };
      setBlocks(prev => [...prev, newBlock]);
      blockToDrag = newBlock;
    }
    
    // Save original positions of all blocks
    const positions = {};
    blocks.forEach(b => {
      positions[b.id] = { x: b.x, y: b.y, connectedTo: b.connectedTo };
    });
    if (isFromPalette) {
      positions[blockToDrag.id] = { x: blockToDrag.x, y: blockToDrag.y, connectedTo: null };
    }
    
    const connectedIds = isFromPalette ? [] : getConnectedBlocks(blockToDrag.id);
    
    dragStateRef.current = {
      offset: {
        x: isFromPalette ? 90 : e.clientX - blockToDrag.x - containerRef.current.getBoundingClientRect().left,
        y: isFromPalette ? 30 : e.clientY - blockToDrag.y - containerRef.current.getBoundingClientRect().top
      },
      originalPositions: positions,
      connectedIds: connectedIds,
      isFromPalette: isFromPalette
    };
    
    setDragging(blockToDrag.id);
  };

  const handleMouseMove = useCallback((e) => {
    if (!dragging || !containerRef.current) return;

    const containerRect = containerRef.current.getBoundingClientRect();
    const newX = e.clientX - containerRect.left - dragStateRef.current.offset.x;
    const newY = e.clientY - containerRect.top - dragStateRef.current.offset.y;

    const connectedBlockIds = dragStateRef.current.connectedIds;
    const draggedChainHeight = (connectedBlockIds.length + 1) * BLOCK_HEIGHT;
    const originalPositions = dragStateRef.current.originalPositions;

    // Find if we're hovering between two connected blocks
    let insertGap = null;
    
    for (const block of blocks) {
      if (block.id === dragging || connectedBlockIds.includes(block.id)) continue;
      
      // Check if dragged block is near the bottom of this block
      const distanceX = Math.abs(block.x - newX);
      const distanceY = Math.abs((block.y + BLOCK_HEIGHT) - newY);
      
      if (distanceX < SNAP_DISTANCE && distanceY < SNAP_DISTANCE) {
        insertGap = { afterBlockId: block.id, height: draggedChainHeight, x: block.x };
        break;
      }
    }
    
    setPreviewGap(insertGap);

    // Detect trash hover: over palette or workspace trash corner
    const workspaceRect = containerRef.current.getBoundingClientRect();
    const paletteRect = paletteRef.current?.getBoundingClientRect();
    if (paletteRect) {
      const centerXAbs = workspaceRect.left + newX + BLOCK_WIDTH / 2;
      const centerYAbs = workspaceRect.top + newY + BLOCK_HEIGHT / 2;
      const overPalette = centerXAbs >= paletteRect.left && centerXAbs <= paletteRect.right && centerYAbs >= paletteRect.top && centerYAbs <= paletteRect.bottom;
      if (overPalette) {
        setHoverTrash('palette');
      } else if (
        newX > workspaceRect.width - TRASH_ZONE_WIDTH - BLOCK_WIDTH &&
        newY > workspaceRect.height - TRASH_ZONE_HEIGHT - BLOCK_HEIGHT
      ) {
        setHoverTrash('workspace');
      } else {
        setHoverTrash(null);
      }
    }

    setBlocks(prev => {
      const draggedBlock = prev.find(b => b.id === dragging);
      const deltaX = newX - draggedBlock.x;
      const deltaY = newY - draggedBlock.y;

      return prev.map(block => {
        // Move the dragged block and its chain
        if (block.id === dragging) {
          return { ...block, x: newX, y: newY };
        } else if (connectedBlockIds.includes(block.id)) {
          return { ...block, x: block.x + deltaX, y: block.y + deltaY };
        }
        
        // Create space for preview or reset to original position
        if (insertGap) {
          // If there's a gap preview, shift blocks down
          if (block.connectedTo === insertGap.afterBlockId) {
            const targetBlock = prev.find(b => b.id === insertGap.afterBlockId);
            const originalPos = originalPositions[block.id];
            
            if (originalPos && originalPos.connectedTo === insertGap.afterBlockId) {
              return { ...block, y: Math.round(targetBlock.y + BLOCK_HEIGHT + insertGap.height) };
            }
          }
        } else {
          // No gap preview - return blocks to their original positions (except dragging blocks)
          const originalPos = originalPositions[block.id];
          if (originalPos && !connectedBlockIds.includes(block.id) && block.id !== dragging) {
            return { ...block, x: Math.round(originalPos.x), y: Math.round(originalPos.y) };
          }
        }
        
        return block;
      });
    });
    // update ref for hoverTrash to ensure mouseup sees latest value
    hoverTrashRef.current = hoverTrash;
  }, [dragging, blocks, SNAP_DISTANCE, BLOCK_HEIGHT]);

  const handleMouseUp = useCallback((e) => {
    if (!dragging) return;

    const connectedBlockIds = dragStateRef.current.connectedIds;
    const originalPositions = dragStateRef.current.originalPositions;
    const isFromPalette = dragStateRef.current.isFromPalette;

    setBlocks(prev => {
      // Detect deletion using cursor position (palette or workspace trash)
      const clientX = e?.clientX;
      const clientY = e?.clientY;
      const paletteRect = paletteRef.current?.getBoundingClientRect();
      const workspaceRect = containerRef.current?.getBoundingClientRect();
      let overPalette = false;
      let overWorkspaceTrash = false;

      if (clientX != null && clientY != null) {
        if (paletteRect) {
          overPalette = clientX >= paletteRect.left && clientX <= paletteRect.right && clientY >= paletteRect.top && clientY <= paletteRect.bottom;
        }
        if (workspaceRect) {
          const relX = clientX - workspaceRect.left;
          const relY = clientY - workspaceRect.top;
          overWorkspaceTrash = relX > workspaceRect.width - TRASH_ZONE_WIDTH && relY > workspaceRect.height - TRASH_ZONE_HEIGHT;
        }
      }

      const hoverTarget = hoverTrashRef.current;
      if (overPalette || overWorkspaceTrash || hoverTarget) {
        const idsToRemove = new Set([dragging, ...connectedBlockIds]);
        return prev.filter(b => !idsToRemove.has(b.id));
      }

      const draggedBlock = prev.find(b => b.id === dragging);
      const containerRect = containerRef.current?.getBoundingClientRect();
      const outsideCanvas = containerRect
        ? (
            draggedBlock.x < -BLOCK_WIDTH / 2 ||
            draggedBlock.y < -BLOCK_HEIGHT / 2 ||
            draggedBlock.x > containerRect.width - BLOCK_WIDTH / 2 ||
            draggedBlock.y > containerRect.height - BLOCK_HEIGHT / 2
          )
        : false;
      let snapped = false;
      let snapToBlockId = null;

      // Find potential snap target
      for (const block of prev) {
        if (block.id === dragging || connectedBlockIds.includes(block.id)) continue;

        const distanceX = Math.abs(block.x - draggedBlock.x);
        const distanceY = Math.abs((block.y + BLOCK_HEIGHT) - draggedBlock.y);

        if (distanceX < SNAP_DISTANCE && distanceY < SNAP_DISTANCE) {
          snapped = true;
          snapToBlockId = block.id;
          break;
        }
      }

      if (snapped && snapToBlockId !== null) {
        const snapToBlock = prev.find(b => b.id === snapToBlockId);
        const previouslyConnected = prev.find(b => b.connectedTo === snapToBlockId);
        return prev.map(block => {
          // Position dragged block and its chain
          if (block.id === dragging) {
            return {
              ...block,
              x: Math.round(snapToBlock.x),
              y: Math.round(snapToBlock.y + BLOCK_HEIGHT),
              connectedTo: snapToBlockId
            };
          } else if (connectedBlockIds.includes(block.id)) {
            const draggedBlockIndex = connectedBlockIds.indexOf(block.id);
            return {
              ...block,
              x: Math.round(snapToBlock.x),
              y: Math.round(snapToBlock.y + BLOCK_HEIGHT + (draggedBlockIndex + 1) * BLOCK_HEIGHT)
            };
          }
          
          // Shift down blocks that were previously connected
          if (previouslyConnected && block.id === previouslyConnected.id) {
            const lastInChain = connectedBlockIds.length > 0 
              ? prev.find(b => b.id === connectedBlockIds[connectedBlockIds.length - 1])
              : prev.find(b => b.id === dragging);
            
            return {
              ...block,
              y: Math.round(lastInChain.y + BLOCK_HEIGHT),
              connectedTo: connectedBlockIds.length > 0 
                ? connectedBlockIds[connectedBlockIds.length - 1] 
                : dragging
            };
          }
          
          // Adjust the rest of the chain
          if (previouslyConnected) {
            const chainStartsAt = previouslyConnected.id;
            let currentChainBlock = prev.find(b => b.id === chainStartsAt);
            const chainIds = [chainStartsAt];
            
            while (currentChainBlock) {
              const nextInChain = prev.find(b => b.connectedTo === currentChainBlock.id);
              if (nextInChain && nextInChain.id !== dragging && !connectedBlockIds.includes(nextInChain.id)) {
                chainIds.push(nextInChain.id);
                currentChainBlock = nextInChain;
              } else {
                break;
              }
            }
            
            if (chainIds.includes(block.id)) {
              const indexInChain = chainIds.indexOf(block.id);
              const lastInDraggedChain = connectedBlockIds.length > 0 
                ? prev.find(b => b.id === connectedBlockIds[connectedBlockIds.length - 1])
                : prev.find(b => b.id === dragging);
              
              return {
                ...block,
                y: Math.round(lastInDraggedChain.y + (indexInChain + 1) * BLOCK_HEIGHT)
              };
            }
          }
          
          return block;
        });
      } else {
        // Not snapped -> if from palette and dropped outside canvas, remove; otherwise revert
        if (isFromPalette && outsideCanvas) {
          return prev.filter(block => block.id !== dragging);
        }
        const hoverTarget = hoverTrashRef.current;
        if (hoverTarget) {
          const idsToRemove = new Set([dragging, ...connectedBlockIds]);
          return prev.filter(b => !idsToRemove.has(b.id));
        }
        // Keep where dropped. If existing block, detach from its previous parent.
        if (isFromPalette) {
          return prev;
        }
        return prev.map(block => (
          block.id === dragging
            ? { ...block, connectedTo: null }
            : block
        ));
      }
    });

    setDragging(null);
    setPreviewGap(null);
    setHoverTrash(null);
    hoverTrashRef.current = null;
  }, [dragging, SNAP_DISTANCE, BLOCK_HEIGHT]);

  const handleDeleteChain = (headId) => {
    setBlocks(prev => {
      const chainIds = [];
      let currentId = headId;
      while (currentId !== null) {
        chainIds.push(currentId);
        const nextBlock = prev.find(b => b.connectedTo === currentId);
        currentId = nextBlock ? nextBlock.id : null;
      }
      const idsToRemove = new Set(chainIds);
      return prev.filter(b => !idsToRemove.has(b.id));
    });
  };

  const handleInputChange = (blockId, inputIndex, value) => {
    setBlocks(prev => prev.map(block => {
      if (block.id === blockId) {
        const newInputs = [...block.inputs];
        newInputs[inputIndex] = { ...newInputs[inputIndex], value };
        return { ...block, inputs: newInputs };
      }
      return block;
    }));
  };

  // Serialize chains to instruction set JSON
  const blockToInstruction = (block) => {
    const t = block.text;
    const val = (i) => (block.inputs && block.inputs[i] ? block.inputs[i].value : undefined);
    if (t === 'Move') return { op: 'move', args: { steps: Number(val(0)) || 0 } };
    if (t === 'Turn') return { op: 'turn', args: { dir: val(0), degrees: Number(val(1)) || 0 } };
    if (t === 'Say') return { op: 'say', args: { text: val(0) || '' } };
    if (t === 'Think') return { op: 'think', args: { text: val(0) || '' } };
    if (t === 'Play Sound') return { op: 'playSound', args: { name: val(0) || '' } };
    if (t === 'Wait') return { op: 'wait', args: { seconds: Number(val(0)) || 0 } };
    if (t === 'Go to x:') return { op: 'goto', args: { x: Number(val(0)) || 0, y: Number(val(1)) || 0 } };
    if (t === 'Set variable to') return { op: 'set', args: { value: Number(val(0)) || 0 } };
    if (t === 'Change variable by') return { op: 'change', args: { delta: Number(val(0)) || 0 } };
    // Minecraft macros
    if (t === 'Mine') return { op: 'mc.mine', args: { block: val(0) || 'stone' } };
    if (t === 'Go to XZ') return { op: 'mc.goto', args: { x: Number(val(0)) || 0, z: Number(val(1)) || 0 } };
    if (t === 'Place Block') return { op: 'mc.place', args: { block: val(0) || 'cobblestone' } };
    if (t === 'Craft Item') return { op: 'mc.craft', args: { item: val(0) || 'torch' } };
    if (t === 'Smelt Item') return { op: 'mc.smelt', args: { item: val(0) || 'iron_ore' } };
    if (t === 'Equip Tool') return { op: 'mc.equip', args: { item: val(0) || 'stone_pickaxe' } };
    if (t === 'Attack Target') return { op: 'mc.attack', args: { mode: val(0) || 'nearest', name: val(1) || '' } };
    if (t === 'Interact') return { op: 'mc.interact', args: { target: val(0) || 'crafting_table' } };
    if (t === 'Chat') return { op: 'mc.chat', args: { text: val(0) || '' } };
    if (t === 'Pathfind to XZ') return { op: 'mc.pathfind', args: { x: Number(val(0)) || 0, z: Number(val(1)) || 0 } };
    if (t === 'Follow Player') return { op: 'mc.follow', args: { name: val(0) || '' } };
    if (t === 'Build Line') return { op: 'mc.buildLine', args: { length: Number(val(0)) || 0, block: val(1) || 'cobblestone' } };
    if (t === 'Farm Crop') return { op: 'mc.farm', args: { crop: val(0) || 'wheat', radius: Number(val(1)) || 0 } };
    if (t === 'Fish') return { op: 'mc.fish', args: { seconds: Number(val(0)) || 0 } };
    if (t === 'Eat') return { op: 'mc.eat', args: { item: val(0) || 'bread' } };
    if (t === 'Deposit to Chest') return { op: 'mc.deposit', args: { item: val(0) || '', count: Number(val(1)) || 0 } };
    if (t === 'Withdraw from Chest') return { op: 'mc.withdraw', args: { item: val(0) || '', count: Number(val(1)) || 0 } };
    if (t === 'Open Chest') return { op: 'mc.openChest', args: { x: Number(val(0)) || 0, z: Number(val(1)) || 0 } };
    if (t === 'Close Chest') return { op: 'mc.closeChest', args: {} };
    if (t === 'Drop Item') return { op: 'mc.drop', args: { item: val(0) || '', count: Number(val(1)) || 0 } };
    if (t === 'Pickup Item') return { op: 'mc.pickup', args: { item: val(0) || '' } };
    if (t === 'Set Waypoint') return { op: 'mc.setWaypoint', args: { name: val(0) || '', x: Number(val(1)) || 0, z: Number(val(2)) || 0 } };
    if (t === 'Go to Waypoint') return { op: 'mc.gotoWaypoint', args: { name: val(0) || '' } };
    if (t === 'Patrol Waypoints') return { op: 'mc.patrol', args: { names: (val(0) || '').split(',').map(s => s.trim()).filter(Boolean) } };
    return { op: 'custom', args: { text: t, inputs: block.inputs || [] } };
  };

  const getChainFromHead = (headId) => {
    const chain = [];
    let currentId = headId;
    while (currentId !== null) {
      const b = blocks.find(bb => bb.id === currentId);
      if (!b) break;
      chain.push(b);
      const next = blocks.find(bb => bb.connectedTo === currentId);
      currentId = next ? next.id : null;
    }
    return chain;
  };

  const exportInstructionSet = () => {
    // Chains anchored to start and free chains
    const startChains = [];
    const startNext = blocks.find(b => b.connectedTo === 0);
    if (startNext) {
      const chain = getChainFromHead(startNext.id);
      startChains.push(chain.map(blockToInstruction));
    }
    const heads = blocks.filter(b => b.connectedTo === null && b.type !== 'start');
    const freeChains = heads.map(h => getChainFromHead(h.id).map(blockToInstruction));
    const payload = {
      version: 1,
      startChains,
      freeChains,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'instruction-set.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const saveWorkspace = () => {
    const data = { blocks };
    localStorage.setItem('scratch_workspace', JSON.stringify(data));
  };

  const loadWorkspace = () => {
    const raw = localStorage.getItem('scratch_workspace');
    if (!raw) return;
    try {
      const data = JSON.parse(raw);
      if (data && Array.isArray(data.blocks)) {
        setBlocks(data.blocks);
        const maxId = data.blocks.reduce((m, b) => Math.max(m, b.id), 0);
        nextIdRef.current = maxId + 1;
      }
    } catch {}
  };

  const clearWorkspace = () => {
    // Keep start block
    setBlocks(prev => prev.filter(b => b.type === 'start'));
  };

  const handleImportFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const json = JSON.parse(reader.result);
        // If has blocks, treat as saved workspace; else if instruction set, ignore positions
        if (json && Array.isArray(json.blocks)) {
          setBlocks(json.blocks);
          const maxId = json.blocks.reduce((m, b) => Math.max(m, b.id), 0);
          nextIdRef.current = maxId + 1;
        } else {
          // Load instruction set as free chain: map to blocks roughly
          const newBlocks = [{ id: 0, x: 300, y: 50, color: 'var(--start-color)', text: '🚩 Start', type: 'start', connectedTo: null }];
          let id = 1;
          const makeBlock = (instr, x, y, connectedTo) => {
            const colorMap = { move: 'var(--motion-color)', turn: 'var(--motion-color)', goto: 'var(--motion-color)', say: 'var(--looks-color)', think: 'var(--looks-color)', playSound: 'var(--sound-color)', wait: 'var(--events-color)', set: 'var(--variables-color)', change: 'var(--variables-color)',
              'mc.mine': 'var(--minecraft-color)', 'mc.goto': 'var(--minecraft-color)', 'mc.place': 'var(--minecraft-color)', 'mc.craft': 'var(--minecraft-color)', 'mc.smelt': 'var(--minecraft-color)', 'mc.equip': 'var(--minecraft-color)', 'mc.attack': 'var(--minecraft-color)', 'mc.interact': 'var(--minecraft-color)', 'mc.chat': 'var(--minecraft-color)', 'mc.pathfind': 'var(--minecraft-color)', 'mc.follow': 'var(--minecraft-color)', 'mc.buildLine': 'var(--minecraft-color)', 'mc.farm': 'var(--minecraft-color)', 'mc.fish': 'var(--minecraft-color)', 'mc.eat': 'var(--minecraft-color)', 'mc.deposit': 'var(--minecraft-color)', 'mc.withdraw': 'var(--minecraft-color)', 'mc.openChest': 'var(--minecraft-color)', 'mc.closeChest': 'var(--minecraft-color)', 'mc.drop': 'var(--minecraft-color)', 'mc.pickup': 'var(--minecraft-color)', 'mc.setWaypoint': 'var(--minecraft-color)', 'mc.gotoWaypoint': 'var(--minecraft-color)', 'mc.patrol': 'var(--minecraft-color)'
            };
            const textMap = { move: 'Move', turn: 'Turn', goto: 'Go to x:', say: 'Say', think: 'Think', playSound: 'Play Sound', wait: 'Wait', set: 'Set variable to', change: 'Change variable by',
              'mc.mine': 'Mine', 'mc.goto': 'Go to XZ', 'mc.place': 'Place Block', 'mc.craft': 'Craft Item', 'mc.smelt': 'Smelt Item', 'mc.equip': 'Equip Tool', 'mc.attack': 'Attack Target', 'mc.interact': 'Interact', 'mc.chat': 'Chat', 'mc.pathfind': 'Pathfind to XZ', 'mc.follow': 'Follow Player', 'mc.buildLine': 'Build Line', 'mc.farm': 'Farm Crop', 'mc.fish': 'Fish', 'mc.eat': 'Eat', 'mc.deposit': 'Deposit to Chest', 'mc.withdraw': 'Withdraw from Chest', 'mc.openChest': 'Open Chest', 'mc.closeChest': 'Close Chest', 'mc.drop': 'Drop Item', 'mc.pickup': 'Pickup Item', 'mc.setWaypoint': 'Set Waypoint', 'mc.gotoWaypoint': 'Go to Waypoint', 'mc.patrol': 'Patrol Waypoints' };
            const category = instr.op && instr.op.startsWith('mc.') ? 'Minecraft' : undefined;
            const block = { id: id++, x, y, color: colorMap[instr.op] || '#34495e', text: textMap[instr.op] || 'Custom', type: 'action', connectedTo, ...(category ? { category } : {}) };
            if (instr.op === 'move') block.inputs = [{ value: String(instr.args?.steps ?? 0) }];
            else if (instr.op === 'turn') block.inputs = [{ type: 'dropdown', value: String(instr.args?.dir ?? 'right'), options: ['right', 'left'] }, { value: String(instr.args?.degrees ?? 0) }];
            else if (instr.op === 'goto') block.inputs = [{ value: String(instr.args?.x ?? 0) }, { value: String(instr.args?.y ?? 0) }];
            else if (instr.op === 'say' || instr.op === 'think') block.inputs = [{ value: String(instr.args?.text ?? '') }];
            else if (instr.op === 'wait') block.inputs = [{ value: String(instr.args?.seconds ?? 0) }];
            else if (instr.op === 'playSound') block.inputs = [{ value: String(instr.args?.name ?? '') }];
            else if (instr.op === 'set') block.inputs = [{ value: String(instr.args?.value ?? 0) }];
            else if (instr.op === 'change') block.inputs = [{ value: String(instr.args?.delta ?? 0) }];
            else if (instr.op === 'mc.mine') block.inputs = [{ type: 'dropdown', value: String(instr.args?.block ?? 'stone'), options: ['stone','coal_ore','iron_ore','diamond_ore','log','sand'] }];
            else if (instr.op === 'mc.goto') block.inputs = [{ value: String(instr.args?.x ?? 0) }, { value: String(instr.args?.z ?? 0) }];
            else if (instr.op === 'mc.place') block.inputs = [{ value: String(instr.args?.block ?? 'cobblestone') }];
            else if (instr.op === 'mc.craft') block.inputs = [{ type: 'dropdown', value: String(instr.args?.item ?? 'torch'), options: ['torch','planks','stick','crafting_table','stone_pickaxe','iron_pickaxe'] }];
            else if (instr.op === 'mc.smelt') block.inputs = [{ value: String(instr.args?.item ?? 'iron_ore') }];
            else if (instr.op === 'mc.equip') block.inputs = [{ type: 'dropdown', value: String(instr.args?.item ?? 'stone_pickaxe'), options: ['wooden_pickaxe','stone_pickaxe','iron_pickaxe','diamond_pickaxe','sword','axe'] }];
            else if (instr.op === 'mc.attack') block.inputs = [{ type: 'dropdown', value: String(instr.args?.mode ?? 'nearest'), options: ['nearest','by_name'] }, { value: String(instr.args?.name ?? '') }];
            else if (instr.op === 'mc.interact') block.inputs = [{ type: 'dropdown', value: String(instr.args?.target ?? 'crafting_table'), options: ['crafting_table','furnace','chest','door'] }];
            else if (instr.op === 'mc.chat') block.inputs = [{ value: String(instr.args?.text ?? '') }];
            else if (instr.op === 'mc.pathfind') block.inputs = [{ value: String(instr.args?.x ?? 0) }, { value: String(instr.args?.z ?? 0) }];
            else if (instr.op === 'mc.follow') block.inputs = [{ value: String(instr.args?.name ?? '') }];
            else if (instr.op === 'mc.buildLine') block.inputs = [{ value: String(instr.args?.length ?? 0) }, { value: String(instr.args?.block ?? 'cobblestone') }];
            else if (instr.op === 'mc.farm') block.inputs = [{ type: 'dropdown', value: String(instr.args?.crop ?? 'wheat'), options: ['wheat','carrot','potato'] }, { value: String(instr.args?.radius ?? 0) }];
            else if (instr.op === 'mc.fish') block.inputs = [{ value: String(instr.args?.seconds ?? 0) }];
            else if (instr.op === 'mc.eat') block.inputs = [{ value: String(instr.args?.item ?? 'bread') }];
            else if (instr.op === 'mc.deposit') block.inputs = [{ value: String(instr.args?.item ?? '') }, { value: String(instr.args?.count ?? 0) }];
            else if (instr.op === 'mc.withdraw') block.inputs = [{ value: String(instr.args?.item ?? '') }, { value: String(instr.args?.count ?? 0) }];
            else if (instr.op === 'mc.openChest') block.inputs = [{ value: String(instr.args?.x ?? 0) }, { value: String(instr.args?.z ?? 0) }];
            else if (instr.op === 'mc.closeChest') block.inputs = [];
            else if (instr.op === 'mc.drop') block.inputs = [{ value: String(instr.args?.item ?? '') }, { value: String(instr.args?.count ?? 0) }];
            else if (instr.op === 'mc.pickup') block.inputs = [{ value: String(instr.args?.item ?? '') }];
            else if (instr.op === 'mc.setWaypoint') block.inputs = [{ value: String(instr.args?.name ?? '') }, { value: String(instr.args?.x ?? 0) }, { value: String(instr.args?.z ?? 0) }];
            else if (instr.op === 'mc.gotoWaypoint') block.inputs = [{ value: String(instr.args?.name ?? '') }];
            else if (instr.op === 'mc.patrol') block.inputs = [{ value: String((instr.args?.names || []).join(', ')) }];
            return block;
          };
          let y = 120;
          const addChains = (chains, anchorToStart) => {
            (chains || []).forEach(chain => {
              let connectedTo = anchorToStart ? 0 : null;
              let x = anchorToStart ? 300 : 50;
              chain.forEach(instr => {
                const b = makeBlock(instr, x, y, connectedTo);
                newBlocks.push(b);
                connectedTo = b.id;
                y += BLOCK_HEIGHT;
              });
              y += BLOCK_HEIGHT;
            });
          };
          addChains(json.startChains, true);
          addChains(json.freeChains, false);
          setBlocks(newBlocks);
          nextIdRef.current = id;
        }
      } catch {}
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file);
  };

  const filteredBlocks = selectedCategory === 'All' 
    ? blockLibrary 
    : blockLibrary.filter(block => block.category === selectedCategory);

  return (
    <div 
      className="App"
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      <div className="header">
        <h1>🎨 Scratch-Style Block Dragging</h1>
        <div className="toolbar">
          <button className="tool-btn" onClick={saveWorkspace} title="Save to browser">Save</button>
          <button className="tool-btn" onClick={loadWorkspace} title="Load from browser">Load</button>
          <button className="tool-btn" onClick={exportInstructionSet} title="Export instruction JSON">Export JSON</button>
          <label className="tool-btn file-btn" title="Import JSON">
            Import JSON
            <input ref={fileInputRef} type="file" accept="application/json" onChange={handleImportFile} />
          </label>
          <button className="tool-btn danger" onClick={clearWorkspace} title="Clear workspace">Clear</button>
          <button className="tool-btn" onClick={() => setSettingsOpen(true)} title="Open settings">Settings</button>
        </div>
      </div>
      
      <div className="container">
        <div className={`palette ${hoverTrash === 'palette' ? 'trash-active' : ''}`} ref={paletteRef}>
          <h2>Block Library</h2>
          <div className="category-tabs">
            {categories.map(category => (
              <button
                key={category}
                className={`category-tab ${selectedCategory === category ? 'active' : ''}`}
                onClick={() => setSelectedCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>
          <div className="palette-blocks">
            {filteredBlocks.map((blockTemplate, index) => (
              <div
                key={index}
                className={`palette-block ${blockTemplate.category ? blockTemplate.category.toLowerCase() : ''}`}
                style={theme === 'space' ? undefined : { backgroundColor: blockTemplate.color }}
                onMouseDown={(e) => handleMouseDown(e, blockTemplate, true)}
              >
                <span className="block-text">{blockTemplate.text}</span>
                {blockTemplate.inputs && blockTemplate.inputs.map((input, idx) => (
                  <React.Fragment key={idx}>
                    <div className="block-input-preview">{input.type === 'dropdown' ? input.value : input.value}</div>
                    {idx === 0 && blockTemplate.suffix && blockTemplate.text === 'Go to x:' && <span className="block-text">{blockTemplate.suffix}</span>}
                  </React.Fragment>
                ))}
                {blockTemplate.suffix && blockTemplate.text !== 'Go to x:' && <span className="block-text">{blockTemplate.suffix}</span>}
              </div>
            ))}
          </div>
        </div>
        
        <div className="workspace" ref={containerRef}>
        <div className={`trash-zone ${hoverTrash === 'workspace' ? 'active' : ''}`}>🗑️ Drag here to delete</div>
        {previewGap && (
          <div
            className="preview-gap"
            style={{
              left: `${blocks.find(b => b.id === previewGap.afterBlockId)?.x}px`,
              top: `${blocks.find(b => b.id === previewGap.afterBlockId)?.y + BLOCK_HEIGHT}px`,
              height: `${previewGap.height}px`,
            }}
          />
        )}
        {blocks.map(block => (
          <div
            key={block.id}
            className={`block ${block.type === 'start' ? 'start-block' : ''} ${dragging === block.id ? 'dragging' : ''} ${block.category ? block.category.toLowerCase() : ''}`}
            style={{
              left: `${block.x}px`,
              top: `${block.y}px`,
              ...(theme === 'space' ? {} : { backgroundColor: block.color }),
            }}
            onMouseDown={(e) => handleMouseDown(e, block, false)}
          >
            {block.connectedTo === null && block.type !== 'start' && (
              <button
                className="block-close"
                onClick={(ev) => { ev.stopPropagation(); handleDeleteChain(block.id); }}
                title="Delete chain"
              >
                ✕
              </button>
            )}
            <span className="block-text">{block.text}</span>
            {block.inputs && block.inputs.map((input, index) => (
              <React.Fragment key={index}>
                {input.type === 'dropdown' ? (
                  <select
                    className="block-select"
                    value={input.value}
                    onChange={(e) => handleInputChange(block.id, index, e.target.value)}
                    onClick={(e) => e.stopPropagation()}
                    onMouseDown={(e) => e.stopPropagation()}
                  >
                    {Array.isArray(input.options) && input.options.map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    className="block-input"
                    value={input.value}
                    onChange={(e) => handleInputChange(block.id, index, e.target.value)}
                    onClick={(e) => e.stopPropagation()}
                  />
                )}
                {index === 0 && block.suffix && block.text === 'Go to x:' && <span className="block-text">{block.suffix}</span>}
              </React.Fragment>
            ))}
            {block.suffix && block.text !== 'Go to x:' && <span className="block-text">{block.suffix}</span>}
            {block.connectedTo && <div className="connector">↑</div>}
          </div>
        ))}
        </div>
      </div>
      {settingsOpen && (
        <div className="settings-modal" onMouseDown={() => setSettingsOpen(false)}>
          <div className="settings-card" onMouseDown={(e) => e.stopPropagation()}>
            <div className="settings-header">
              <h3>Settings</h3>
              <button className="settings-close" onClick={() => setSettingsOpen(false)}>✕</button>
            </div>
            <div className="settings-content">
              <label className="settings-label">Theme</label>
              <div className="settings-options">
                <label className="radio">
                  <input type="radio" name="theme" value="bubbly" checked={theme === 'bubbly'} onChange={(e) => setTheme(e.target.value)} />
                  Bubbly
                </label>
                <label className="radio">
                  <input type="radio" name="theme" value="space" checked={theme === 'space'} onChange={(e) => setTheme(e.target.value)} />
                  Space
                </label>
              </div>
              {theme === 'space' && (
                <div className="space-settings">
                  <label className="settings-label">Glow Color</label>
                  <input type="color" value={spaceSettings.glowColor} onChange={(e) => setSpaceSettings(s => ({ ...s, glowColor: e.target.value }))} />
                  <div className="settings-options" style={{ marginTop: 12 }}>
                    <label className="radio">
                      <input type="checkbox" checked={spaceSettings.animations} onChange={(e) => setSpaceSettings(s => ({ ...s, animations: e.target.checked }))} />
                      Enable Animations
                    </label>
                    <label className="radio">
                      <span>Intensity</span>
                      <select value={spaceSettings.intensity} onChange={(e) => setSpaceSettings(s => ({ ...s, intensity: e.target.value }))} className="block-select" style={{ marginLeft: 8 }}>
                        <option value="calm">Calm</option>
                        <option value="lively">Lively</option>
                      </select>
                    </label>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
