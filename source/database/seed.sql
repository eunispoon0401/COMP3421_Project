-- U0000001 and U0000004 are admin

INSERT INTO Users (user_id, user_name, email, password,admin) VALUES
('U0000001', 'Love Pet', 'lovepet1010@gmail.com', '$2b$10$Z0QPMINZEZ1YFTKMKtQQ5uDhSPD.aC5EsLJFqS8dqJwrYbRhKfL0.', 1),
('U0000002', 'Mary', 'marym030811@gmail.com', '$2b$10$9tL5fyWs1EoIOGZQyiMatuBQLIE9B4TEBg1ZoVpx7Zkyalx/PjxsK', 0),
('U0000003', 'Chris Wong', 'chriswong0826@gmail.com', '$2b$10$cRepF7toD2hFD8ZtRJ6Yx.3yuuN.VDe/G2LJ5A40bTHRrHGoju5zG', 0),
('U0000004', 'ePet Shop', 'ePetShop@gmail.com', '$2b$10$iuE9RiuPEqg.tjHOP6ydCeH2atEC1qPp8e84MTfC0CtQ39YRikBQe', 1),
('U0000005', 'Bot', 'bot001@gmail.com', '$2b$10$xOHtgdDZtZxK5gszBlmozefhiFv5wB/vdlhMpqUbb93j4x6cql6Ui', 0);

INSERT INTO Category (category_id, category_name) VALUES
('C0000001', 'Pet Toy'),
('C0000002', 'Pet Food'),
('C0000003', 'Other');

INSERT INTO Product (product_id, product_name, price, stock, image_url, category_id, supplier_id, is_active) VALUES
('P0000001', 'Good Cat Food', 258.0, 100, 'https://images.unsplash.com/photo-1645421098569-f4bc6a5e5c99?q=80&w=987&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D', 'C0000002', 'U0000001', 1),
('P0000002', 'Robot Fish', 199.9, 20, '', 'C0000001', 'U0000001', 1),
('P0000003', 'Good Dog Food', 266.0, 55, 'https://images.unsplash.com/photo-1647616350787-6428e907a7fa?q=80&w=685&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D', 'C0000002', 'U0000001', 1),
('P0000004', 'Chewing Toy', 68.0, 60, 'https://images.unsplash.com/photo-1535294435445-d7249524ef2e?q=80&w=870&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D', 'C0000001', 'U0000004', 1),
('P0000005', 'Pet Camera', 540.0, 77, 'https://images.unsplash.com/photo-1665655034566-d0f219bd23b3?q=80&w=870&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D', 'C0000003', 'U0000004', 1),
('P0000006', 'Crystal Litter', 56.5, 24, '', 'C0000003', 'U0000004', 1),
('P0000007', 'Puzzle Toy', 299.0, 0, '', 'C0000001', 'U0000004', 1),
('P0000008', 'Yummy Cat Cans', 20.5, 0, 'https://images.unsplash.com/photo-1696507398228-78f0368ddbc1?q=80&w=928&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D', 'C0000002', 'U0000004', 1);

INSERT INTO Trans (trans_id, user_id, total_price, trans_time, status) VALUES
('T0000001', 'U0000002', 886.0, '2026-11-05 10:33:20', 0),
('T0000002', 'U0000005', 1127.5, '2026-11-09 23:01:47', 1);

INSERT INTO Item (trans_id, product_id, quantity, unit_price, status, finish_date) VALUES
('T0000001', 'P0000003', 3, 250.0, 1, '2026-11-07 10:33:20'),
('T0000001', 'P0000004', 2, 68.0, 0, ''),
('T0000002', 'P0000005', 1, 530.5, 1, '2026-11-10 23:01:47'),
('T0000002', 'P0000006', 2, 199.0, 1, '2026-11-10 23:01:47'),
('T0000002', 'P0000002', 1, 199.0, 1, '2026-11-10 23:01:47');