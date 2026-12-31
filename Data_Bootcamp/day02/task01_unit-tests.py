import unittest
from io import StringIO
from contextlib import redirect_stdout

from task01 import Athlete


class TestAthlete(unittest.TestCase):

    def test_constructor(self):
        athlete = Athlete("Bob", "France", "2000-01-01")
        self.assertEqual(athlete.name, "Bob")
        self.assertEqual(athlete.country, "France")
        self.assertEqual(athlete.birthdate, "2000-01-01")
        self.assertEqual(athlete.records, {})

    def test_add_record_valid(self):
        athlete = Athlete("Bob", "France", "2000-01-01")
        athlete.add_record("Championship A", 2)
        self.assertEqual(athlete.records["Championship A"], 2) 
    def test_add_record_overwrite(self):
        athlete = Athlete("Bob", "France", "2000-01-01")
        athlete.add_record("Championship A", 2)
        athlete.add_record("Championship A", 1)
        self.assertEqual(athlete.records["Championship A"], 1) 

    def test_add_record_invalid_name(self):
        athlete = Athlete("Bob", "France", "2000-01-01")
        with self.assertRaises(ValueError):
            athlete.add_record("", 2)

    def test_add_record_invalid_rank_type(self):
        athlete = Athlete("Bob", "France", "2000-01-01")
        with self.assertRaises(ValueError):
            athlete.add_record("Championship A", "2")

    def test_add_record_invalid_rank_value(self):
        athlete = Athlete("Bob", "France", "2000-01-01")
        with self.assertRaises(ValueError):
            athlete.add_record("Championship A", 0)

    def test_print_without_records(self):
        athlete = Athlete("Bob", "France", "2000-01-01")

        expected_output = (
            "My name is Bob, from France.\n"
            "My birth date is 2000-01-01.\n"
        )

        f = StringIO()
        with redirect_stdout(f):
            athlete.print()

        self.assertEqual(f.getvalue(), expected_output)

    def test_print_with_records_sorted(self):
        athlete = Athlete("Bob", "France", "2000-01-01")
        athlete.add_record("2021 Sucre Championship", 3)
        athlete.add_record("2020 La Paz Championship", 2)

        expected_output = (
            "My name is Bob, from France.\n"
            "My birth date is 2000-01-01.\n"
            "My records are:\n"
            "Rank 2 at the 2020 La Paz Championship\n"
            "Rank 3 at the 2021 Sucre Championship\n"
        )

        f = StringIO()
        with redirect_stdout(f):
            athlete.print()

        self.assertEqual(f.getvalue(), expected_output)


if __name__ == "__main__":
    unittest.main()
