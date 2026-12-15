"""Generate low-poly GLB models for Abyss Tycoon 3D using headless Blender."""
import math
import os
import bpy
import bmesh
from mathutils import Vector, Matrix

OUT_DIR = "/workspace/assets/models"
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, base_color, roughness=0.7, metallic=0.0, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    bsdf = nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission is not None:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def add_beveled_box(name, size, loc, rot=(0, 0, 0), mat=None, bevel_width=0.03):
    mesh = bpy.data.meshes.new(name + "_mesh")
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    if bevel_width > 0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel_width, segments=1, affect='EDGES')
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = Vector(loc)
    obj.rotation_euler = rot
    if mat:
        obj.data.materials.append(mat)
    return obj


def add_cylinder(name, radius_bottom, radius_top, depth, segs, loc, rot=(0, 0, 0), mat=None):
    mesh = bpy.data.meshes.new(name + "_mesh")
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=segs,
        radius1=radius_bottom,
        radius2=radius_top,
        depth=depth,
    )
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = Vector(loc)
    obj.rotation_euler = rot
    if mat:
        obj.data.materials.append(mat)
    return obj


def finalize_and_export(filepath, ground_to_zero=True):
    objs = [o for o in bpy.context.collection.objects if o.type == 'MESH']
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    if not objs:
        return

    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

    # Smart UV unwrap and vertex color bake (simple height-based AO tint) for each mesh
    for o in objs:
        bpy.ops.object.select_all(action='DESELECT')
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.02)
        bpy.ops.object.mode_set(mode='OBJECT')

        # Add subtle height AO vertex color attribute
        mesh = o.data
        if not mesh.color_attributes:
            vcol = mesh.color_attributes.new(name="Col", type='BYTE_COLOR', domain='CORNER')
            zs = [v.co.z for v in mesh.vertices]
            min_z = min(zs) if zs else 0.0
            max_z = max(zs) if zs else 1.0
            span = max(max_z - min_z, 0.001)
            for poly in mesh.polygons:
                for loop_idx in poly.loop_indices:
                    v = mesh.vertices[mesh.loops[loop_idx].vertex_index]
                    t = (v.co.z - min_z) / span
                    ao = 0.72 + 0.28 * t
                    vcol.data[loop_idx].color = (ao, ao, ao, 1.0)

    if ground_to_zero:
        min_z = float('inf')
        for o in objs:
            for corner in o.bound_box:
                wc = o.matrix_world @ Vector(corner)
                if wc.z < min_z:
                    min_z = wc.z
        if math.isfinite(min_z) and abs(min_z) > 1e-5:
            for o in objs:
                o.location.z -= min_z

    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format='GLB',
        export_lights=False,
        export_cameras=False,
        export_image_format='AUTO',
        export_image_quality=85,
        export_yup=True,
    )
    print(f"Exported {filepath}")


def build_cash_register_desk():
    clear_scene()
    wood = make_mat("DeskWood", (0.42, 0.27, 0.14), roughness=0.78)
    wood_dark = make_mat("DeskWoodDark", (0.28, 0.17, 0.09), roughness=0.82)
    steel = make_mat("Steel", (0.24, 0.28, 0.33), roughness=0.45, metallic=0.75)
    teal = make_mat("RegisterTeal", (0.14, 0.44, 0.42), roughness=0.38, metallic=0.45)
    brass = make_mat("Brass", (0.82, 0.64, 0.22), roughness=0.3, metallic=0.88)
    keys_mat = make_mat("KeyCap", (0.92, 0.90, 0.82), roughness=0.5)
    screen_mat = make_mat("LEDScreen", (0.08, 0.95, 0.45), roughness=0.2, emission=(0.1, 1.0, 0.48), emission_strength=2.2)
    paper = make_mat("LedgerPaper", (0.94, 0.91, 0.80), roughness=0.88)
    hazard = make_mat("HazardYellow", (0.92, 0.72, 0.10), roughness=0.5)

    # Desk tabletop
    add_beveled_box("DeskTop", (2.1, 1.15, 0.10), (0, 0, 0.92), mat=wood, bevel_width=0.02)
    # Apron & drawers under desk
    add_beveled_box("DeskBody", (1.92, 0.98, 0.42), (0, 0, 0.66), mat=wood_dark, bevel_width=0.015)
    # 4 sturdy steel legs
    for sx in (-0.90, 0.90):
        for sy in (-0.44, 0.44):
            add_beveled_box(f"Leg_{sx}_{sy}", (0.10, 0.10, 0.88), (sx, sy, 0.44), mat=steel, bevel_width=0.01)
    # Hazard stripe front bumper
    add_beveled_box("DeskHazard", (1.96, 0.06, 0.10), (0, -0.50, 0.78), mat=hazard, bevel_width=0.01)

    # Physical Cash Register (center-right on desk, facing -Y toward operator)
    rx, ry, rz = 0.25, 0.02, 0.97
    # Cash drawer base
    add_beveled_box("RegDrawerBase", (0.68, 0.56, 0.16), (rx, ry, rz + 0.08), mat=steel, bevel_width=0.015)
    add_beveled_box("RegDrawerFront", (0.58, 0.06, 0.11), (rx, ry - 0.28, rz + 0.08), mat=brass, bevel_width=0.01)
    add_cylinder("RegDrawerHandle", 0.025, 0.025, 0.16, 10, (rx, ry - 0.32, rz + 0.08), rot=(0, math.pi / 2, 0), mat=brass)

    # Register main chunky body
    add_beveled_box("RegBodyLower", (0.60, 0.44, 0.24), (rx, ry + 0.04, rz + 0.26), mat=teal, bevel_width=0.025)
    add_beveled_box("RegBodyUpper", (0.56, 0.28, 0.24), (rx, ry + 0.11, rz + 0.46), mat=teal, bevel_width=0.025)

    # Angled keypad bed
    add_beveled_box("RegKeypadBed", (0.48, 0.24, 0.06), (rx, ry - 0.12, rz + 0.29), rot=(0.45, 0, 0), mat=steel, bevel_width=0.01)
    # Individual chunky keys (3x4 grid)
    for r in range(3):
        for c in range(4):
            kx = rx - 0.15 + c * 0.10
            ky = ry - 0.19 + r * 0.07
            kz = rz + 0.30 + r * 0.032
            add_beveled_box(f"Key_{r}_{c}", (0.065, 0.048, 0.04), (kx, ky, kz), rot=(0.45, 0, 0), mat=keys_mat, bevel_width=0.008)

    # Side crank lever
    add_cylinder("RegCrankShaft", 0.025, 0.025, 0.12, 10, (rx + 0.33, ry + 0.04, rz + 0.30), rot=(0, math.pi / 2, 0), mat=brass)
    add_beveled_box("RegCrankArm", (0.03, 0.05, 0.22), (rx + 0.38, ry + 0.04, rz + 0.39), mat=brass, bevel_width=0.006)
    add_cylinder("RegCrankKnob", 0.032, 0.032, 0.09, 10, (rx + 0.43, ry + 0.04, rz + 0.48), rot=(0, math.pi / 2, 0), mat=wood_dark)

    # Top glowing price display box
    add_beveled_box("RegDisplayHood", (0.46, 0.18, 0.16), (rx, ry + 0.10, rz + 0.65), mat=brass, bevel_width=0.015)
    add_beveled_box("RegLEDScreen", (0.38, 0.04, 0.10), (rx, ry + 0.01, rz + 0.65), mat=screen_mat, bevel_width=0.005)

    # Site Clipboard & Ledger Notebook on left side of desk
    add_beveled_box("Clipboard", (0.42, 0.54, 0.025), (-0.56, -0.05, rz + 0.015), rot=(0, 0, 0.22), mat=wood_dark, bevel_width=0.005)
    add_beveled_box("LedgerSheet", (0.36, 0.46, 0.018), (-0.56, -0.05, rz + 0.032), rot=(0, 0, 0.22), mat=paper, bevel_width=0.003)
    add_beveled_box("ClipboardClip", (0.14, 0.05, 0.03), (-0.61, 0.17, rz + 0.045), rot=(0, 0, 0.22), mat=brass, bevel_width=0.005)

    finalize_and_export(os.path.join(OUT_DIR, "cash_register_desk.glb"), ground_to_zero=True)


def build_conveyor_dropper():
    clear_scene()
    frame = make_mat("ConveyorFrame", (0.20, 0.25, 0.30), roughness=0.5, metallic=0.7)
    hazard = make_mat("ConveyorYellow", (0.94, 0.70, 0.10), roughness=0.45, metallic=0.2)
    belt = make_mat("BeltRubber", (0.12, 0.13, 0.15), roughness=0.88)
    slat = make_mat("BeltSlat", (0.32, 0.36, 0.40), roughness=0.6, metallic=0.5)
    hopper = make_mat("HopperOrange", (0.85, 0.36, 0.12), roughness=0.55, metallic=0.35)
    beacon = make_mat("BeaconAmber", (1.0, 0.62, 0.08), roughness=0.25, emission=(1.0, 0.55, 0.05), emission_strength=2.0)

    # Conveyor faces +Y (overhanging the pit in +Y, hopper at -Y)
    # Support trestle legs
    for sx in (-0.72, 0.72):
        add_beveled_box(f"LegBack_{sx}", (0.16, 0.16, 1.35), (sx, -1.35, 0.68), mat=frame, bevel_width=0.015)
        add_beveled_box(f"LegFront_{sx}", (0.16, 0.16, 1.55), (sx, 0.35, 0.78), mat=frame, bevel_width=0.015)
        # Side girder rails (slightly inclined upward toward pit edge)
        add_beveled_box(f"SideRail_{sx}", (0.14, 3.8, 0.32), (sx, -0.1, 1.55), rot=(0.08, 0, 0), mat=hazard, bevel_width=0.02)

    # Cross base skids
    add_beveled_box("BaseSkidL", (0.28, 2.2, 0.12), (-0.72, -0.5, 0.06), mat=frame, bevel_width=0.015)
    add_beveled_box("BaseSkidR", (0.28, 2.2, 0.12), (0.72, -0.5, 0.06), mat=frame, bevel_width=0.015)

    # Belt bed
    add_beveled_box("BeltBed", (1.30, 3.65, 0.16), (0, -0.1, 1.48), rot=(0.08, 0, 0), mat=belt, bevel_width=0.02)

    # Belt slats along top
    for i in range(9):
        y = -1.6 + i * 0.40
        z = 1.48 + (y + 0.1) * math.sin(0.08) + 0.09
        add_beveled_box(f"Slat_{i}", (1.22, 0.08, 0.05), (0, y, z), rot=(0.08, 0, 0), mat=slat, bevel_width=0.008)

    # Front discharge roller & chute lip
    add_cylinder("FrontRoller", 0.14, 0.14, 1.38, 12, (0, 1.72, 1.62), rot=(0, math.pi / 2, 0), mat=slat)
    add_beveled_box("ChuteLip", (1.36, 0.45, 0.08), (0, 1.98, 1.48), rot=(-0.45, 0, 0), mat=hazard, bevel_width=0.01)

    # Rear material hopper funnel
    add_beveled_box("HopperBack", (1.56, 0.14, 0.95), (0, -1.95, 2.02), rot=(-0.22, 0, 0), mat=hopper, bevel_width=0.02)
    add_beveled_box("HopperLeft", (0.14, 1.15, 0.95), (-0.78, -1.45, 2.02), rot=(0, 0.22, 0), mat=hopper, bevel_width=0.02)
    add_beveled_box("HopperRight", (0.14, 1.15, 0.95), (0.78, -1.45, 2.02), rot=(0, -0.22, 0), mat=hopper, bevel_width=0.02)

    # Warning beacon on side post
    add_cylinder("BeaconPost", 0.04, 0.04, 0.55, 8, (0.78, 0.45, 1.98), mat=frame)
    add_cylinder("BeaconLight", 0.09, 0.07, 0.16, 10, (0.78, 0.45, 2.30), mat=beacon)

    finalize_and_export(os.path.join(OUT_DIR, "conveyor_dropper.glb"), ground_to_zero=True)


def build_shovel_vm():
    clear_scene()
    wood = make_mat("ShovelWood", (0.58, 0.36, 0.18), roughness=0.72)
    steel = make_mat("ShovelSteel", (0.52, 0.56, 0.62), roughness=0.35, metallic=0.82)
    grip = make_mat("ShovelGrip", (0.85, 0.25, 0.15), roughness=0.6)
    dirt = make_mat("BladeDirt", (0.38, 0.26, 0.15), roughness=0.92)

    # Handle shaft along +Y (pointing forward in Blender, becomes -Z in Three.js)
    add_cylinder("Shaft", 0.032, 0.028, 1.05, 10, (0, 0.0, 0), rot=(math.pi / 2, 0, 0), mat=wood)
    # D-grip at rear (-Y)
    add_beveled_box("GripBar", (0.14, 0.045, 0.045), (0, -0.58, 0), mat=grip, bevel_width=0.01)
    add_beveled_box("GripSideL", (0.03, 0.12, 0.03), (-0.06, -0.52, 0), mat=steel, bevel_width=0.005)
    add_beveled_box("GripSideR", (0.03, 0.12, 0.03), (0.06, -0.52, 0), mat=steel, bevel_width=0.005)
    # Collar
    add_cylinder("Collar", 0.042, 0.038, 0.16, 10, (0, 0.54, 0), rot=(math.pi / 2, 0, 0), mat=steel)
    # Chunky scooped blade
    add_beveled_box("BladeMain", (0.32, 0.38, 0.028), (0, 0.78, -0.02), rot=(-0.14, 0, 0), mat=steel, bevel_width=0.008)
    add_beveled_box("BladeLipL", (0.03, 0.36, 0.065), (-0.155, 0.78, 0.005), rot=(-0.14, 0.2, 0), mat=steel, bevel_width=0.006)
    add_beveled_box("BladeLipR", (0.03, 0.36, 0.065), (0.155, 0.78, 0.005), rot=(-0.14, -0.2, 0), mat=steel, bevel_width=0.006)
    # Mound of soil resting on shovel blade
    add_beveled_box("BladeDirt", (0.22, 0.22, 0.09), (0, 0.76, 0.04), rot=(-0.12, 0.08, 0.2), mat=dirt, bevel_width=0.03)

    finalize_and_export(os.path.join(OUT_DIR, "shovel_vm.glb"), ground_to_zero=False)


def build_wheelbarrow_vm():
    clear_scene()
    wood = make_mat("BarrowHandle", (0.52, 0.32, 0.16), roughness=0.75)
    tub = make_mat("BarrowTub", (0.76, 0.30, 0.14), roughness=0.52, metallic=0.45)
    rim = make_mat("BarrowRim", (0.30, 0.34, 0.38), roughness=0.45, metallic=0.75)
    dirt = make_mat("BarrowDirt", (0.42, 0.30, 0.18), roughness=0.92)
    rock = make_mat("BarrowRock", (0.56, 0.58, 0.60), roughness=0.85)

    # Two chunky handles extending toward player (-Y)
    for sx in (-0.34, 0.34):
        add_cylinder(f"Handle_{sx}", 0.034, 0.030, 0.85, 8, (sx, -0.32, -0.05), rot=(math.pi / 2, 0, 0), mat=wood)

    # Trapezoidal steel tub ahead of handles (+Y)
    add_beveled_box("TubBottom", (0.72, 0.78, 0.06), (0, 0.42, -0.18), mat=tub, bevel_width=0.015)
    add_beveled_box("TubBack", (0.74, 0.06, 0.34), (0, 0.04, -0.02), rot=(-0.22, 0, 0), mat=tub, bevel_width=0.015)
    add_beveled_box("TubFront", (0.78, 0.06, 0.38), (0, 0.84, 0.01), rot=(0.35, 0, 0), mat=tub, bevel_width=0.015)
    add_beveled_box("TubLeft", (0.06, 0.84, 0.34), (-0.38, 0.44, -0.01), rot=(0, -0.18, 0), mat=tub, bevel_width=0.015)
    add_beveled_box("TubRight", (0.06, 0.84, 0.34), (0.38, 0.44, -0.01), rot=(0, 0.18, 0), mat=tub, bevel_width=0.015)
    # Front rim bar
    add_beveled_box("FrontRim", (0.82, 0.06, 0.06), (0, 0.90, 0.18), mat=rim, bevel_width=0.01)

    # Heaped dirt & rocks inside tub
    add_beveled_box("HeapDirt", (0.64, 0.66, 0.26), (0, 0.44, 0.04), mat=dirt, bevel_width=0.08)
    add_beveled_box("HeapRock1", (0.20, 0.18, 0.16), (-0.14, 0.50, 0.18), rot=(0.3, 0.5, 0.2), mat=rock, bevel_width=0.04)
    add_beveled_box("HeapRock2", (0.18, 0.16, 0.14), (0.16, 0.36, 0.17), rot=(-0.2, 0.4, 0.6), mat=rock, bevel_width=0.04)

    finalize_and_export(os.path.join(OUT_DIR, "wheelbarrow_vm.glb"), ground_to_zero=False)


def build_launcher_vm():
    clear_scene()
    body = make_mat("LauncherBody", (0.22, 0.27, 0.34), roughness=0.42, metallic=0.72)
    yellow = make_mat("LauncherYellow", (0.94, 0.72, 0.10), roughness=0.45, metallic=0.25)
    brass = make_mat("LauncherBrass", (0.80, 0.60, 0.20), roughness=0.32, metallic=0.85)
    glow = make_mat("LauncherGlow", (0.15, 0.88, 1.0), roughness=0.2, emission=(0.15, 0.90, 1.0), emission_strength=2.5)
    grip = make_mat("LauncherGrip", (0.14, 0.15, 0.17), roughness=0.82)

    # Main receiver chassis
    add_beveled_box("Receiver", (0.26, 0.58, 0.28), (0, 0.05, 0.0), mat=body, bevel_width=0.025)
    add_beveled_box("TopRail", (0.16, 0.46, 0.07), (0, 0.08, 0.17), mat=yellow, bevel_width=0.012)
    # Chunky pneumatic barrel pointing +Y
    add_cylinder("Barrel", 0.115, 0.105, 0.62, 12, (0, 0.58, 0.02), rot=(math.pi / 2, 0, 0), mat=body)
    add_cylinder("MuzzleRing", 0.138, 0.132, 0.12, 12, (0, 0.88, 0.02), rot=(math.pi / 2, 0, 0), mat=yellow)
    # Gravity coil rings along barrel
    for y in (0.44, 0.62, 0.76):
        add_cylinder(f"Coil_{y}", 0.128, 0.128, 0.045, 12, (0, y, 0.02), rot=(math.pi / 2, 0, 0), mat=glow)
    # Side pressure canister
    add_cylinder("Canister", 0.068, 0.068, 0.42, 10, (-0.18, 0.18, -0.02), rot=(math.pi / 2, 0, 0), mat=brass)
    # Rear grip
    add_beveled_box("Grip", (0.10, 0.14, 0.24), (0, -0.18, -0.20), rot=(0.25, 0, 0), mat=grip, bevel_width=0.015)

    finalize_and_export(os.path.join(OUT_DIR, "launcher_vm.glb"), ground_to_zero=False)


if __name__ == "__main__":
    build_cash_register_desk()
    build_conveyor_dropper()
    build_shovel_vm()
    build_wheelbarrow_vm()
    build_launcher_vm()
    print("All GLB models built successfully.")
