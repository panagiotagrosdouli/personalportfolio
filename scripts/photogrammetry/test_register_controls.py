import unittest
import numpy as np
from register_controls import register
class RegistrationTests(unittest.TestCase):
    def test_known_transform_and_held_out_error(self):
        r=np.array([[0,-1,0],[1,0,0],[0,0,1]])
        def row(i,p,e=0):
            return {"id":str(i),"source":p,"enu_m":(2*r@np.array(p)+[4,5,6]+[e,0,0]).tolist()}
        data={"controls":[row(0,[0,0,0]),row(1,[1,0,0]),row(2,[0,1,0]),row(3,[0,0,1])],"checks":[row(4,[2,3,4],.1)]}
        result=register(data)
        self.assertAlmostEqual(result["scale"],2)
        self.assertAlmostEqual(result["controls"]["rmse_m"],0,places=9)
        self.assertAlmostEqual(result["held_out_checks"]["rmse_m"],.1)
        data["checks"][0]["id"]="0"
        with self.assertRaises(ValueError):register(data)
