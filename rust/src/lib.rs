use godot::classes::{INode2D, InputEvent, InputEventMouseButton, Node2D};
use godot::global::MouseButton;
use godot::prelude::*;

struct MyExtension;

#[gdextension]
unsafe impl ExtensionLibrary for MyExtension {}

const ROWS: usize = 5;
const COLS: usize = 9;
const TILE_SIZE: f32 = 80.0;
const OFFSET_X: f32 = 100.0;
const OFFSET_Y: f32 = 100.0;

#[derive(GodotClass)]
#[class(base=Node2D)]
struct GameBoard {
    base: Base<Node2D>,
    grid: [[u8; COLS]; ROWS],
    rice: i32,
    rice_timer: f64,
}

#[godot_api]
impl GameBoard {
    #[func]
    fn get_rice(&self) -> i32 {
        self.rice
    }
}

#[godot_api]
impl INode2D for GameBoard {
    fn init(base: Base<Node2D>) -> Self {
        Self {
            base,
            grid: [[0; COLS]; ROWS],
            rice: 100,
            rice_timer: 0.0,
        }
    }

    fn process(&mut self, delta: f64) {
        self.rice_timer += delta;
        if self.rice_timer >= 5.0 {
            self.rice_timer -= 5.0;
            self.rice += 25;
        }
    }

    fn input(&mut self, event: Gd<InputEvent>) {
        if let Ok(mouse_event) = event.try_cast::<InputEventMouseButton>() {
            if mouse_event.is_pressed() && mouse_event.get_button_index() == MouseButton::LEFT {
                let pos = mouse_event.get_position();
                let col = ((pos.x - OFFSET_X) / TILE_SIZE).floor() as isize;
                let row = ((pos.y - OFFSET_Y) / TILE_SIZE).floor() as isize;

                if row >= 0 && row < ROWS as isize && col >= 0 && col < COLS as isize {
                    let (r, c) = (row as usize, col as usize);
                    if self.grid[r][c] == 0 && self.rice >= 50 {
                        self.grid[r][c] = 1;
                        self.rice -= 50;
                        self.base_mut().queue_redraw();
                    }
                }
            }
        }
    }

    fn draw(&mut self) {
        for row in 0..ROWS {
            for col in 0..COLS {
                let x = OFFSET_X + col as f32 * TILE_SIZE;
                let y = OFFSET_Y + row as f32 * TILE_SIZE;
                let rect = Rect2::new(
                    Vector2::new(x, y),
                    Vector2::new(TILE_SIZE - 2.0, TILE_SIZE - 2.0),
                );
                let color = if self.grid[row][col] == 0 {
                    Color::GREEN
                } else {
                    Color::BLUE
                };
                self.base_mut().draw_rect(rect, color);
            }
        }
    }
}
