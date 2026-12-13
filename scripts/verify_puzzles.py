import itertools

def solve_soul(conduit):
    cols, rows = conduit['cols'], conduit['rows']
    emitter = conduit['emitter']
    core = conduit['soulCore']
    mirrors = conduit['mirrors']
    obstacles = conduit['obstacles']
    
    for angles in itertools.product([45, 135], repeat=len(mirrors)):
        m_map = { (m['x'], m['y']): a for m, a in zip(mirrors, angles) }
        curX, curY, curDir = emitter['x'], emitter['y'], emitter['dir']
        step = 0
        success = False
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
            print(f"Soul Conduit {conduit['id']}: SOLVED with angles: {angles}")
            return True
    print(f"Soul Conduit {conduit['id']}: FAILED TO SOLVE!")
    return False

c1 = {
  'id': 1, 'cols': 5, 'rows': 4,
  'emitter': {'x': 0, 'y': 1, 'dir': 'right'},
  'soulCore': {'x': 4, 'y': 3},
  'mirrors': [{'x': 2, 'y': 1}, {'x': 2, 'y': 3}],
  'obstacles': [{'x': 1, 'y': 2}, {'x': 3, 'y': 1}]
}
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

print("=== CHECKING SOUL STONE ===")
solve_soul(c1)
solve_soul(c2)
solve_soul(c3)

# Check Space Stone Mazes
def solve_space(sector):
    cols, rows = sector['cols'], sector['rows']
    start = (sector['start']['col'], sector['start']['row'])
    goal = (sector['goal']['col'], sector['goal']['row'])
    blocked = set((a['col'], a['row']) for a in sector['asteroids'])
    blocked.update((b['col'], b['row']) for b in sector['barriers'] if b.get('active', True))
    
    from collections import deque
    q = deque([start])
    visited = {start}
    parent = {}
    found = False
    while q:
        curr = q.popleft()
        if curr == goal:
            found = True
            break
        for dx, dy in [(0, 1), (0, -1), (1, 0), (-1, 0)]:
            nx, ny = curr[0] + dx, curr[1] + dy
            if 0 <= nx < cols and 0 <= ny < rows and (nx, ny) not in blocked and (nx, ny) not in visited:
                visited.add((nx, ny))
                parent[(nx, ny)] = curr
                q.append((nx, ny))
    
    if found:
        path = []
        c = goal
        while c != start:
            path.append(c)
            c = parent[c]
        path.append(start)
        path.reverse()
        print(f"Space Sector {sector['id']}: SOLVED with length {len(path)}: {path}")
        return True
    else:
        print(f"Space Sector {sector['id']}: FAILED TO SOLVE!")
        return False

s1 = {
    'id': 1, 'cols': 7, 'rows': 5,
    'start': {'col': 0, 'row': 2}, 'goal': {'col': 6, 'row': 2},
    'asteroids': [{'col': 1, 'row': 0}, {'col': 1, 'row': 4}, {'col': 2, 'row': 1}, {'col': 2, 'row': 3}, {'col': 4, 'row': 0}, {'col': 4, 'row': 2}, {'col': 4, 'row': 4}, {'col': 5, 'row': 1}],
    'barriers': []
}
s2 = {
    'id': 2, 'cols': 8, 'rows': 6,
    'start': {'col': 0, 'row': 0}, 'goal': {'col': 7, 'row': 5},
    'asteroids': [{'col': 1, 'row': 1}, {'col': 1, 'row': 2}, {'col': 1, 'row': 4}, {'col': 3, 'row': 0}, {'col': 3, 'row': 2}, {'col': 3, 'row': 3}, {'col': 3, 'row': 5}, {'col': 5, 'row': 1}, {'col': 5, 'row': 2}, {'col': 5, 'row': 4}],
    'barriers': [{'col': 2, 'row': 4, 'active': True}, {'col': 6, 'row': 1, 'active': True}]
}
s3 = {
    'id': 3, 'cols': 9, 'rows': 6,
    'start': {'col': 0, 'row': 3}, 'goal': {'col': 8, 'row': 2},
    'asteroids': [{'col': 1, 'row': 1}, {'col': 1, 'row': 4}, {'col': 2, 'row': 2}, {'col': 3, 'row': 0}, {'col': 3, 'row': 5}, {'col': 4, 'row': 2}, {'col': 4, 'row': 3}, {'col': 5, 'row': 0}, {'col': 5, 'row': 5}, {'col': 6, 'row': 2}, {'col': 7, 'row': 1}, {'col': 7, 'row': 4}],
    'barriers': [{'col': 3, 'row': 2, 'active': True}, {'col': 5, 'row': 3, 'active': True}]
}

print("=== CHECKING SPACE STONE ===")
solve_space(s1)
solve_space(s2)
solve_space(s3)
