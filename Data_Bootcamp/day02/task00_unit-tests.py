import unittest

from task00 import multiply, multiply2, multiply10, getSecondMax


class TestMultiply(unittest.TestCase):
    def test_multiply_integers(self):
        self.assertEqual(multiply(3, 4), 12)

    def test_multiply_negative(self):
        self.assertEqual(multiply(-3, 4), -12)

    def test_multiply_floats(self):
        self.assertAlmostEqual(multiply(1.5, 2), 3.0)


class TestMultiply2(unittest.TestCase):
    def test_multiply2_int(self):
        self.assertEqual(multiply2(3), 6)

    def test_multiply2_float(self):
        self.assertAlmostEqual(multiply2(1.5), 3.0)

    def test_multiply2_negative(self):
        self.assertEqual(multiply2(-2), -4)


class TestMultiply10(unittest.TestCase):
    def test_multiply10_int(self):
        self.assertEqual(multiply10(3), 30)

    def test_multiply10_float(self):
        self.assertAlmostEqual(multiply10(1.5), 15.0)

    def test_multiply10_negative(self):
        self.assertEqual(multiply10(-2), -20)


class TestGetSecondMax(unittest.TestCase):
    def test_second_max_basic(self):
        self.assertEqual(getSecondMax([12, 2, 1]), 2)

    def test_second_max_error(self):
        with self.assertRaises(ValueError):
            getSecondMax([5])
        with self.assertRaises(ValueError):
            getSecondMax([3, 3, 3])
        
if __name__ == "__main__":
    unittest.main()
