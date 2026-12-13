import itertools

def test_conduit(conduit):
    cols, rows = conduit['cols'], conduit['rows']
    emitter = conduit['emitter']
    core = conduit['soulCore']
    mirrors = conduit['mirrors']
    obstacles = conduit['obstacles']
    
    solutions = []
    for angles in itertools.product([45, 135], repeat=len(mirrors)):
        m_map = { (m['x'], m['y']): a for m, a in zip(mirrors, angles) }
        curX, curY, curDir = emitter['x'], emitter['y'], emitter['dir']
        step = 0
        success = False
        path = [(curX, curY)]
        while step < 40:
            step += 1
            if curDir == 'right': curX += 1
            elif curDir == 'left': curX -= 1
            elif curDir == 'down': curY += 1
            elif curDir == 'up': curY -= 1
            
            if curX < 0 or curX >= cols or curY < 0 or curY >= rows:
                break
            if any(o['x'] == curX and o['y'] == curY for o in obstacles):
                break
            path.append((curX, curY))
            if curX == core['x'] and curY == core['y']:
                success = True
                break
            if (curX, curY) in m_map:
                ang = m_map[(curX, curY)]
                if ang == 45:
                    if curDir == 'right': curDir = 'up'
                    elif curDir == 'left': curDir = 'down'
                    elif curDir == 'up': curDir = 'right'
                    elif curDir == 'down': curDir = 'left'
                else: # 135
                    if curDir == 'right': curDir = 'down'
                    elif curDir == 'left': curDir = 'up'
                    elif curDir == 'up': curDir = 'left'
                    elif curDir == 'down': curDir = 'right'
        if success:
            solutions.append((angles, path))
            
    print(f"Conduit {conduit['id']}: found {len(solutions)} solution(s)")
    for sol in solutions:
        print("  Angles:", sol[0], "Path length:", len(sol[1]))
    return len(solutions) > 0

c2 = {
  'id': 2, 'cols': 6, 'rows': 5,
  'emitter': {'x': 0, 'y': 0, 'dir': 'down'},
  'soulCore': {'x': 5, 'y': 4},
  'mirrors': [{'x': 0, 'y': 2}, {'x': 3, 'y': 2}, {'x': 3, 'y': 4}],
  'obstacles': [{'x': 0, 'y': 3}, {'x': 4, 'y': 2}, {'x': 2, 'y': 3}]
}

c3 = {
  'id': 3, 'cols': 6, 'rows': 5,
  'emitter': {'x': 0, 'y': 4, 'dir': 'up'},
  'soulCore': {'x': 5, 'y': 1},
  'mirrors': [{'x': 0, 'y': 1}, {'x': 2, 'y': 1}, {'x': 2, 'y': 3}, {'x': 5, 'y': 3}],
  'obstacles': [{'x': 0, 'y': 0}, {'x': 3, 'y': 1}, {'x': 4, 'y': 2}, {'x': 1, 'y': 2}]
}

test_conduit(c2)
test_conduit(c3)
